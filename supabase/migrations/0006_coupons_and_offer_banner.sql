-- ============================================================================
-- 0006: Percentage Coupons (Per-Product / Storewide), Offer Banner & Checkout Discount
-- ============================================================================

-- 1. Offer banner columns on store_settings (for new users / discount announcements)
alter table public.store_settings
  add column if not exists offer_banner_enabled boolean not null default true;

alter table public.store_settings
  add column if not exists offer_banner_badge text not null default 'New User Offer';

alter table public.store_settings
  add column if not exists offer_banner_title text not null default 'First Order Special: Get 10% Off Daily Essentials';

alter table public.store_settings
  add column if not exists offer_banner_subtitle text not null default 'Kotha customers ki welcome gift! Apply code WELCOME10 at checkout — valid on your first order.';

alter table public.store_settings
  add column if not exists offer_banner_code text not null default 'WELCOME10';

alter table public.store_settings
  add column if not exists offer_banner_cta_text text not null default 'Shop & Apply Offer';

alter table public.store_settings
  add column if not exists offer_banner_cta_href text not null default '/products';

-- 2. Coupons table (supports both store-wide and product-specific % coupons)
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(trim(code)) >= 2),
  description text not null default '',
  discount_percent numeric(5, 2) not null check (discount_percent > 0 and discount_percent <= 90),
  product_id uuid references public.products(id) on delete cascade,
  min_order_amount numeric(12, 2) not null default 0 check (min_order_amount >= 0),
  new_users_only boolean not null default false,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

create index if not exists idx_coupons_code on public.coupons(upper(code));
create index if not exists idx_coupons_product on public.coupons(product_id);

alter table public.coupons enable row level security;

drop policy if exists "Active coupons readable for validation" on public.coupons;
create policy "Active coupons readable for validation"
  on public.coupons for select
  using (is_active = true or public.is_admin(auth.uid()));

drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons"
  on public.coupons for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

grant select on public.coupons to anon, authenticated;
grant insert, update, delete on public.coupons to authenticated;
grant all privileges on public.coupons to service_role;

-- Seed welcome 10% coupon for new customers
insert into public.coupons (
  code,
  description,
  discount_percent,
  product_id,
  min_order_amount,
  new_users_only,
  is_active
) values (
  'WELCOME10',
  '10% off your first PVN Mart order (New customer special)',
  10,
  null,
  0,
  true,
  true
) on conflict (code) do nothing;

-- 3. Coupon tracking columns on orders
alter table public.orders
  add column if not exists coupon_code text;

alter table public.orders
  add column if not exists discount_amount numeric(12, 2) not null default 0;

-- 4. Update atomic order creation RPC to validate & apply coupons server-side
drop function if exists public.create_order_atomic(
  uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb, text, text
);

create or replace function public.create_order_atomic(
  p_user_id uuid,
  p_idempotency_key text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_address_line1 text,
  p_address_line2 text,
  p_city text,
  p_state text,
  p_postal_code text,
  p_order_notes text,
  p_payment_method text,
  p_items jsonb,
  p_utr_reference text default null,
  p_screenshot_path text default null,
  p_coupon_code text default null
)
returns table (
  order_id uuid,
  order_number text,
  payment_status text,
  order_status text,
  total_amount numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.orders%rowtype;
  v_settings public.store_settings%rowtype;
  v_coupon public.coupons%rowtype;
  v_coupon_code text := nullif(upper(trim(coalesce(p_coupon_code, ''))), '');
  v_item jsonb;
  v_prod_id uuid;
  v_qty integer;
  v_product public.products%rowtype;
  v_unit_price numeric(12, 2);
  v_subtotal numeric(12, 2) := 0;
  v_eligible_subtotal numeric(12, 2) := 0;
  v_discount numeric(12, 2) := 0;
  v_shipping numeric(12, 2) := 0;
  v_total numeric(12, 2) := 0;
  v_order_id uuid;
  v_order_number text;
  v_payment_status text;
  v_order_status text;
  v_primary_img text;
  v_requested_ids uuid[];
  v_rec record;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'UNAUTHORIZED: Cannot create order for another user.';
  end if;

  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 8 then
    raise exception 'INVALID_IDEMPOTENCY_KEY: Valid idempotency key is required.';
  end if;

  select o.* into v_existing
  from public.orders o
  where o.user_id = p_user_id and o.idempotency_key = p_idempotency_key;

  if found then
    return query
    select v_existing.id, v_existing.order_number, v_existing.payment_status, v_existing.order_status, v_existing.total_amount;
    return;
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART: Order must include at least one item.';
  end if;

  select * into v_settings from public.store_settings where id = 1;
  if not found then
    raise exception 'STORE_NOT_CONFIGURED: Store settings missing.';
  end if;

  if p_payment_method not in ('upi', 'cod') then
    raise exception 'INVALID_PAYMENT_METHOD: Unsupported payment method.';
  end if;

  if p_payment_method = 'cod' and not v_settings.cod_enabled then
    raise exception 'COD_DISABLED: Cash on delivery is currently disabled.';
  end if;

  if p_payment_method = 'upi' then
    if p_screenshot_path is null or length(trim(p_screenshot_path)) = 0 then
      raise exception 'MISSING_PROOF: Payment screenshot is required for manual UPI orders.';
    end if;
  end if;

  -- Lock coupon row if supplied so max_uses checks remain atomic
  if v_coupon_code is not null then
    select * into v_coupon
    from public.coupons
    where upper(code) = v_coupon_code
    for update;

    if not found or not v_coupon.is_active then
      raise exception 'COUPON_INVALID: Coupon code "%" is invalid or inactive.', v_coupon_code;
    end if;

    if v_coupon.expires_at is not null and v_coupon.expires_at < now() then
      raise exception 'COUPON_EXPIRED: Coupon code "%" has expired.', v_coupon_code;
    end if;

    if v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses then
      raise exception 'COUPON_LIMIT_REACHED: Coupon code "%" usage limit reached.', v_coupon_code;
    end if;

    if v_coupon.new_users_only then
      if exists (
        select 1 from public.orders o
        where o.user_id = p_user_id
          and o.order_status <> 'cancelled'
      ) then
        raise exception 'COUPON_NEW_USERS_ONLY: Coupon "%" is only valid on your first order.', v_coupon_code;
      end if;
    end if;
  end if;

  -- Lock all requested product rows in deterministic order to avoid deadlocks
  select array_agg((item ->> 'product_id')::uuid order by (item ->> 'product_id')::uuid)
  into v_requested_ids
  from jsonb_array_elements(p_items) as item;

  for v_rec in
    select id from public.products
    where id = any(v_requested_ids)
    order by id
    for update
  loop
    null;
  end loop;

  -- Validate availability, stock, and compute server-side subtotal
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_prod_id := (v_item ->> 'product_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    if v_qty is null or v_qty <= 0 then
      raise exception 'INVALID_QUANTITY: Quantity must be greater than zero.';
    end if;

    select * into v_product
    from public.products
    where id = v_prod_id;

    if not found or not v_product.is_visible or v_product.is_archived then
      raise exception 'PRODUCT_UNAVAILABLE: One or more selected products are no longer available.';
    end if;

    if v_product.stock < v_qty then
      raise exception 'INSUFFICIENT_STOCK: Insufficient stock for % (available: %, requested: %).', v_product.name, v_product.stock, v_qty;
    end if;

    v_unit_price := coalesce(v_product.sale_price, v_product.price);
    v_subtotal := v_subtotal + (v_unit_price * v_qty);

    if v_coupon_code is not null then
      if v_coupon.product_id is null or v_coupon.product_id = v_prod_id then
        v_eligible_subtotal := v_eligible_subtotal + (v_unit_price * v_qty);
      end if;
    end if;
  end loop;

  -- Validate and calculate coupon discount
  if v_coupon_code is not null then
    if v_subtotal < v_coupon.min_order_amount then
      raise exception 'COUPON_MIN_ORDER: Minimum order of ₹% required for coupon "%".', v_coupon.min_order_amount, v_coupon_code;
    end if;

    if v_eligible_subtotal <= 0 then
      raise exception 'COUPON_PRODUCT_MISSING: Add the qualifying product to your cart to use coupon "%".', v_coupon_code;
    end if;

    v_discount := round((v_eligible_subtotal * v_coupon.discount_percent) / 100.0, 2);
    if v_discount > v_subtotal then
      v_discount := v_subtotal;
    end if;
  end if;

  -- Compute server-side shipping and final payable total
  if v_settings.free_shipping_threshold > 0 and v_subtotal >= v_settings.free_shipping_threshold then
    v_shipping := 0;
  else
    v_shipping := v_settings.shipping_charge;
  end if;
  v_total := greatest(0, v_subtotal - v_discount) + v_shipping;

  if p_payment_method = 'upi' then
    v_payment_status := 'pending_verification';
    v_order_status := 'pending_payment_verification';
  else
    v_payment_status := 'pending';
    v_order_status := v_settings.cod_default_order_status;
  end if;

  v_order_number := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));

  insert into public.orders (
    order_number,
    user_id,
    idempotency_key,
    customer_name,
    customer_phone,
    customer_email,
    shipping_address_line1,
    shipping_address_line2,
    shipping_city,
    shipping_state,
    shipping_postal_code,
    order_notes,
    payment_method,
    payment_status,
    order_status,
    subtotal_amount,
    coupon_code,
    discount_amount,
    shipping_amount,
    total_amount,
    currency
  ) values (
    v_order_number,
    p_user_id,
    p_idempotency_key,
    trim(p_customer_name),
    trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email, '')), ''),
    trim(p_address_line1),
    trim(coalesce(p_address_line2, '')),
    trim(p_city),
    trim(p_state),
    trim(p_postal_code),
    trim(coalesce(p_order_notes, '')),
    p_payment_method,
    v_payment_status,
    v_order_status,
    v_subtotal,
    v_coupon_code,
    v_discount,
    v_shipping,
    v_total,
    v_settings.currency
  )
  returning id into v_order_id;

  if v_coupon_code is not null then
    update public.coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  -- Deduct stock and insert immutable order_items snapshots
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_prod_id := (v_item ->> 'product_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    select * into v_product from public.products where id = v_prod_id;
    v_unit_price := coalesce(v_product.sale_price, v_product.price);

    select image_url into v_primary_img
    from public.product_images
    where product_id = v_prod_id
    order by is_primary desc, sort_order asc
    limit 1;

    update public.products
    set stock = stock - v_qty
    where id = v_prod_id;

    insert into public.order_items (
      order_id,
      product_id,
      product_name_snapshot,
      product_slug_snapshot,
      product_image_snapshot,
      unit_price_snapshot,
      quantity,
      line_total
    ) values (
      v_order_id,
      v_prod_id,
      v_product.name,
      v_product.slug,
      v_primary_img,
      v_unit_price,
      v_qty,
      v_unit_price * v_qty
    );
  end loop;

  insert into public.payment_submissions (
    order_id,
    user_id,
    payment_method,
    utr_reference,
    screenshot_path,
    submitted_amount,
    status
  ) values (
    v_order_id,
    p_user_id,
    p_payment_method,
    case when p_payment_method = 'upi' then nullif(trim(coalesce(p_utr_reference, '')), '') else null end,
    case when p_payment_method = 'upi' then trim(p_screenshot_path) else null end,
    v_total,
    v_payment_status
  );

  insert into public.order_status_history (
    order_id,
    actor_id,
    actor_role,
    action,
    to_order_status,
    to_payment_status,
    note
  ) values (
    v_order_id,
    p_user_id,
    'customer',
    'order_created',
    v_order_status,
    v_payment_status,
    case
      when p_payment_method = 'upi' then 'Manual UPI order submitted for admin verification.'
      else 'Cash on Delivery order placed.'
    end
  );

  return query
  select v_order_id, v_order_number, v_payment_status, v_order_status, v_total;
end;
$$;

grant execute on function public.create_order_atomic(
  uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb, text, text, text
) to authenticated, service_role;

