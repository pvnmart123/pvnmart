-- ============================================================================
-- Single-Vendor E-Commerce Platform Schema, Functions, Triggers, RLS & Storage
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Helper: Automatic updated_at timestamp trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Profiles (extends auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    new.email
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Admin Users
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  full_name text not null default 'Store Admin',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_admin_users_updated_at
  before update on public.admin_users
  for each row execute function public.set_updated_at();

create index if not exists idx_admin_users_user_id on public.admin_users(user_id);

-- Security-definer helper for RLS & RPC authorization
create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = check_user_id
      and is_active = true
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. Categories
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create index if not exists idx_categories_slug on public.categories(slug);
create index if not exists idx_categories_active_sort on public.categories(is_active, sort_order);

-- ----------------------------------------------------------------------------
-- 4. Products & Product Images
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  telugu_name text not null default '',
  search_keywords text not null default '',
  short_description text not null default '',
  description text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  sale_price numeric(12, 2) check (sale_price is null or (sale_price >= 0 and sale_price <= price)),
  sku text,
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_visibility on public.products(is_visible, is_archived, created_at desc);
create index if not exists idx_products_featured on public.products(is_featured) where is_visible = true and is_archived = false;
create index if not exists idx_products_bestseller on public.products(is_bestseller) where is_visible = true and is_archived = false;

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_id on public.product_images(product_id, sort_order);

-- ----------------------------------------------------------------------------
-- 5. Customer Delivery Addresses
-- ----------------------------------------------------------------------------
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text not null default '',
  city text not null,
  state text not null,
  postal_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_addresses_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

create index if not exists idx_addresses_user_id on public.addresses(user_id);

-- ----------------------------------------------------------------------------
-- 6. Store Settings (Configurable Singleton Row)
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Atelier Goods',
  store_tagline text not null default 'Thoughtfully crafted essentials for everyday living.',
  logo_url text,
  hero_title text not null default 'Objects of quiet permanence.',
  hero_subtitle text not null default 'Curated goods designed with honest materials, restrained form, and enduring utility.',
  hero_cta_text text not null default 'Explore Collection',
  hero_cta_href text not null default '/products',
  hero_image_url text,
  promo_title text not null default 'Complimentary shipping on qualifying orders.',
  promo_description text not null default 'Every parcel is carefully inspected, packed to order, and dispatched with full tracking.',
  promo_cta_text text not null default 'Shop Featured',
  promo_cta_href text not null default '/products',
  contact_email text not null default 'support@example.com',
  contact_phone text not null default '+91 98000 00000',
  support_hours text not null default 'Mon–Sat, 10:00 AM – 6:00 PM IST',
  store_address text not null default 'Turakapeta, L.N. Peta Mandal, Srikakulam District, Andhra Pradesh 532458',
  upi_id text not null default 'merchant@upi',
  upi_payee_name text not null default 'Merchant Store',
  upi_qr_url text,
  currency text not null default 'INR' check (currency = 'INR'),
  shipping_charge numeric(12, 2) not null default 99.00 check (shipping_charge >= 0),
  free_shipping_threshold numeric(12, 2) not null default 1499.00 check (free_shipping_threshold >= 0),
  cod_enabled boolean not null default true,
  cod_default_order_status text not null default 'confirmed' check (cod_default_order_status in ('confirmed', 'pending_processing')),
  allowed_proof_formats text[] not null default array['image/jpeg', 'image/png', 'image/webp'],
  max_proof_size_mb integer not null default 5 check (max_proof_size_mb between 1 and 20),
  newsletter_enabled boolean not null default true,
  policies_shipping text not null default 'Orders are processed within 1–2 business days after confirmation. Standard pan-India delivery takes 3–7 business days.',
  policies_returns text not null default 'Unused items in original packaging may be returned within 7 days of delivery. Contact support with your Order ID.',
  policies_privacy text not null default 'We collect only the information required to fulfil and deliver your order. Payment verification screenshots are stored privately and accessed strictly by authorized administrators.',
  policies_terms text not null default 'All prices are listed in INR. Orders placed via manual UPI are confirmed only after payment verification against merchant settlement records.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_store_settings_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 7. Orders, Order Items, Payment Submissions & Audit History
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id),
  idempotency_key text not null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  shipping_address_line1 text not null,
  shipping_address_line2 text not null default '',
  shipping_city text not null,
  shipping_state text not null,
  shipping_postal_code text not null,
  order_notes text not null default '',
  payment_method text not null check (payment_method in ('upi', 'cod')),
  payment_status text not null check (payment_status in ('pending', 'pending_verification', 'verified', 'rejected')),
  order_status text not null check (order_status in (
    'pending_payment_verification',
    'pending_processing',
    'confirmed',
    'packed',
    'shipped',
    'delivered',
    'cancelled'
  )),
  subtotal_amount numeric(12, 2) not null check (subtotal_amount >= 0),
  shipping_amount numeric(12, 2) not null check (shipping_amount >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  currency text not null default 'INR',
  rejection_reason text,
  stock_restored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create index if not exists idx_orders_user_id on public.orders(user_id, created_at desc);
create index if not exists idx_orders_order_number on public.orders(order_number);
create index if not exists idx_orders_payment_status on public.orders(payment_status, created_at desc);
create index if not exists idx_orders_order_status on public.orders(order_status, created_at desc);
create index if not exists idx_orders_customer_phone on public.orders(customer_phone);

-- Enforce valid order and payment state transitions at the DB layer
create or replace function public.enforce_order_state_transition()
returns trigger
language plpgsql
as $$
begin
  -- Payment status transition rules
  if new.payment_status <> old.payment_status then
    if old.payment_status = 'verified' then
      raise exception 'INVALID_PAYMENT_TRANSITION: Cannot modify a verified payment status.';
    end if;
    if old.payment_status = 'rejected' then
      raise exception 'INVALID_PAYMENT_TRANSITION: Cannot modify a rejected payment status.';
    end if;
    if old.payment_status = 'pending_verification' and new.payment_status not in ('verified', 'rejected') then
      raise exception 'INVALID_PAYMENT_TRANSITION: pending_verification can only transition to verified or rejected.';
    end if;
    if old.payment_status = 'pending' and new.payment_status not in ('verified', 'rejected') then
      raise exception 'INVALID_PAYMENT_TRANSITION: pending can only transition to verified or rejected.';
    end if;
  end if;

  -- Prevent UPI orders from entering confirmed/fulfilment statuses without verified payment
  if new.payment_method = 'upi'
     and new.order_status in ('confirmed', 'packed', 'shipped', 'delivered')
     and new.payment_status <> 'verified' then
    raise exception 'INVALID_ORDER_TRANSITION: UPI orders cannot be confirmed or fulfilled before payment verification.';
  end if;

  -- Order status state machine
  if new.order_status <> old.order_status then
    case old.order_status
      when 'pending_payment_verification' then
        if new.order_status not in ('confirmed', 'cancelled') then
          raise exception 'INVALID_ORDER_TRANSITION: Cannot move from pending_payment_verification to %', new.order_status;
        end if;
      when 'pending_processing' then
        if new.order_status not in ('confirmed', 'packed', 'cancelled') then
          raise exception 'INVALID_ORDER_TRANSITION: Cannot move from pending_processing to %', new.order_status;
        end if;
      when 'confirmed' then
        if new.order_status not in ('packed', 'shipped', 'cancelled') then
          raise exception 'INVALID_ORDER_TRANSITION: Cannot move from confirmed to %', new.order_status;
        end if;
      when 'packed' then
        if new.order_status not in ('shipped', 'cancelled') then
          raise exception 'INVALID_ORDER_TRANSITION: Cannot move from packed to %', new.order_status;
        end if;
      when 'shipped' then
        if new.order_status <> 'delivered' then
          raise exception 'INVALID_ORDER_TRANSITION: Shipped orders can only move to delivered.';
        end if;
      when 'delivered' then
        raise exception 'INVALID_ORDER_TRANSITION: Delivered orders are terminal.';
      when 'cancelled' then
        raise exception 'INVALID_ORDER_TRANSITION: Cancelled orders are terminal.';
    end case;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_order_state_transition on public.orders;
create trigger trg_enforce_order_state_transition
  before update on public.orders
  for each row execute function public.enforce_order_state_transition();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_snapshot text not null,
  product_slug_snapshot text,
  product_image_snapshot text,
  unit_price_snapshot numeric(12, 2) not null check (unit_price_snapshot >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(12, 2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);

create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  payment_method text not null check (payment_method in ('upi', 'cod')),
  utr_reference text,
  screenshot_path text,
  submitted_amount numeric(12, 2) not null check (submitted_amount >= 0),
  status text not null check (status in ('pending', 'pending_verification', 'verified', 'rejected')),
  rejection_reason text,
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_payment_submissions_updated_at
  before update on public.payment_submissions
  for each row execute function public.set_updated_at();

create index if not exists idx_payment_submissions_status on public.payment_submissions(status, created_at desc);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_id uuid references auth.users(id),
  actor_role text not null check (actor_role in ('customer', 'admin', 'system')),
  action text not null,
  from_order_status text,
  to_order_status text,
  from_payment_status text,
  to_payment_status text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_status_history_order_id on public.order_status_history(order_id, created_at asc);

-- ----------------------------------------------------------------------------
-- 8. Newsletter Subscribers (Optional configured storefront section)
-- ----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. Atomic Order Creation RPC (Server-side totals, stock locks & idempotency)
-- ----------------------------------------------------------------------------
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
  p_screenshot_path text default null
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
  v_item jsonb;
  v_prod_id uuid;
  v_qty integer;
  v_product public.products%rowtype;
  v_unit_price numeric(12, 2);
  v_subtotal numeric(12, 2) := 0;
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
  -- Verify user identity when invoked with user context
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'UNAUTHORIZED: Cannot create order for another user.';
  end if;

  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 8 then
    raise exception 'INVALID_IDEMPOTENCY_KEY: Valid idempotency key is required.';
  end if;

  -- Check idempotency first to prevent duplicate orders & duplicate stock deductions
  select * into v_existing
  from public.orders
  where user_id = p_user_id and idempotency_key = p_idempotency_key;

  if found then
    return query
    select v_existing.id, v_existing.order_number, v_existing.payment_status, v_existing.order_status, v_existing.total_amount;
    return;
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART: Order must include at least one item.';
  end if;

  -- Load store settings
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
  end loop;

  -- Compute server-side shipping and total
  if v_settings.free_shipping_threshold > 0 and v_subtotal >= v_settings.free_shipping_threshold then
    v_shipping := 0;
  else
    v_shipping := v_settings.shipping_charge;
  end if;
  v_total := v_subtotal + v_shipping;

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
    v_shipping,
    v_total,
    v_settings.currency
  )
  returning id into v_order_id;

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

  -- Record payment submission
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

  -- Record initial audit history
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

-- ----------------------------------------------------------------------------
-- 10. Admin Payment Verification & Order Fulfilment RPCs
-- ----------------------------------------------------------------------------
create or replace function public.admin_verify_payment(
  p_order_id uuid,
  p_admin_id uuid,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin(p_admin_id) then
    raise exception 'FORBIDDEN: Admin privileges required.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'NOT_FOUND: Order not found.';
  end if;

  if v_order.payment_method <> 'upi' then
    raise exception 'INVALID_OPERATION: Only UPI orders require manual UPI verification.';
  end if;

  if v_order.payment_status <> 'pending_verification' then
    raise exception 'INVALID_STATE: Order payment is already %.', v_order.payment_status;
  end if;

  update public.payment_submissions
  set status = 'verified',
      verified_by = p_admin_id,
      verified_at = now()
  where order_id = p_order_id;

  update public.orders
  set payment_status = 'verified',
      order_status = 'confirmed'
  where id = p_order_id;

  insert into public.order_status_history (
    order_id,
    actor_id,
    actor_role,
    action,
    from_order_status,
    to_order_status,
    from_payment_status,
    to_payment_status,
    note
  ) values (
    p_order_id,
    p_admin_id,
    'admin',
    'payment_verified',
    v_order.order_status,
    'confirmed',
    v_order.payment_status,
    'verified',
    coalesce(nullif(trim(p_note), ''), 'UPI payment verified by administrator.')
  );
end;
$$;

create or replace function public.admin_reject_payment(
  p_order_id uuid,
  p_admin_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  if not public.is_admin(p_admin_id) then
    raise exception 'FORBIDDEN: Admin privileges required.';
  end if;

  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'REASON_REQUIRED: A rejection reason is mandatory.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'NOT_FOUND: Order not found.';
  end if;

  if v_order.payment_status <> 'pending_verification' then
    raise exception 'INVALID_STATE: Order payment is already %.', v_order.payment_status;
  end if;

  update public.payment_submissions
  set status = 'rejected',
      rejection_reason = trim(p_reason),
      verified_by = p_admin_id,
      verified_at = now()
  where order_id = p_order_id;

  -- Restore reserved stock safely at most once
  if not v_order.stock_restored then
    for v_item in
      select product_id, quantity from public.order_items where order_id = p_order_id and product_id is not null
    loop
      update public.products set stock = stock + v_item.quantity where id = v_item.product_id;
    end loop;
  end if;

  -- Keep order unconfirmed and expose rejection reason to customer
  update public.orders
  set payment_status = 'rejected',
      rejection_reason = trim(p_reason),
      stock_restored = true
  where id = p_order_id;

  insert into public.order_status_history (
    order_id,
    actor_id,
    actor_role,
    action,
    from_order_status,
    to_order_status,
    from_payment_status,
    to_payment_status,
    note
  ) values (
    p_order_id,
    p_admin_id,
    'admin',
    'payment_rejected',
    v_order.order_status,
    v_order.order_status,
    v_order.payment_status,
    'rejected',
    trim(p_reason)
  );
end;
$$;

create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_admin_id uuid,
  p_new_status text,
  p_mark_cod_paid boolean default false,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_new_payment_status text;
  v_item record;
begin
  if not public.is_admin(p_admin_id) then
    raise exception 'FORBIDDEN: Admin privileges required.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'NOT_FOUND: Order not found.';
  end if;

  v_new_payment_status := v_order.payment_status;
  if p_mark_cod_paid and v_order.payment_method = 'cod' and v_order.payment_status = 'pending' then
    v_new_payment_status := 'verified';
    update public.payment_submissions
    set status = 'verified',
        verified_by = p_admin_id,
        verified_at = now()
    where order_id = p_order_id;
  end if;

  -- Restore stock if cancelling an order whose stock has not yet been restored
  if p_new_status = 'cancelled' and not v_order.stock_restored then
    for v_item in
      select product_id, quantity from public.order_items where order_id = p_order_id and product_id is not null
    loop
      update public.products set stock = stock + v_item.quantity where id = v_item.product_id;
    end loop;
  end if;

  update public.orders
  set order_status = p_new_status,
      payment_status = v_new_payment_status,
      stock_restored = case when p_new_status = 'cancelled' then true else stock_restored end
  where id = p_order_id;

  insert into public.order_status_history (
    order_id,
    actor_id,
    actor_role,
    action,
    from_order_status,
    to_order_status,
    from_payment_status,
    to_payment_status,
    note
  ) values (
    p_order_id,
    p_admin_id,
    'admin',
    'status_updated',
    v_order.order_status,
    p_new_status,
    v_order.payment_status,
    v_new_payment_status,
    nullif(trim(coalesce(p_note, '')), '')
  );
end;
$$;

-- ============================================================================
-- 11. Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.addresses enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_submissions enable row level security;
alter table public.order_status_history enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Profiles
create policy "Users can view own profile or admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin(auth.uid()));

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Admin users
create policy "Admins can view admin roster"
  on public.admin_users for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- Categories
create policy "Public can read active categories, admins read all"
  on public.categories for select
  using (is_active = true or public.is_admin(auth.uid()));

create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Products
create policy "Public can read visible unarchived products, admins read all"
  on public.products for select
  using ((is_visible = true and is_archived = false) or public.is_admin(auth.uid()));

create policy "Admins manage products"
  on public.products for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Product images
create policy "Public can read images of visible products, admins read all"
  on public.product_images for select
  using (
    public.is_admin(auth.uid()) or exists (
      select 1 from public.products p
      where p.id = product_id and p.is_visible = true and p.is_archived = false
    )
  );

create policy "Admins manage product images"
  on public.product_images for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Addresses
create policy "Users manage own addresses"
  on public.addresses for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "Users insert own addresses"
  on public.addresses for insert
  with check (auth.uid() = user_id);

create policy "Users update own addresses"
  on public.addresses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own addresses"
  on public.addresses for delete
  using (auth.uid() = user_id);

-- Store settings
create policy "Anyone can read store settings"
  on public.store_settings for select
  using (true);

create policy "Admins update store settings"
  on public.store_settings for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Orders (read-only for owner/admin; mutations only via security-definer RPCs)
create policy "Customers read own orders, admins read all"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- Order items
create policy "Customers read own order items, admins read all"
  on public.order_items for select
  using (
    public.is_admin(auth.uid()) or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- Payment submissions
create policy "Customers read own payment submissions, admins read all"
  on public.payment_submissions for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- Order status history
create policy "Customers read own order status history, admins read all"
  on public.order_status_history for select
  using (
    public.is_admin(auth.uid()) or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- Newsletter
create policy "Anyone can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  with check (length(trim(email)) > 3);

create policy "Admins view newsletter subscribers"
  on public.newsletter_subscribers for select
  using (public.is_admin(auth.uid()));

-- ============================================================================
-- 12. Storage Buckets & Policies
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('product-media', 'product-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- Public read for product-media, admin write/delete
create policy "Public read product-media"
  on storage.objects for select
  using (bucket_id = 'product-media');

create policy "Admins manage product-media"
  on storage.objects for all
  using (bucket_id = 'product-media' and public.is_admin(auth.uid()))
  with check (bucket_id = 'product-media' and public.is_admin(auth.uid()));

-- Private payment-proofs: authenticated user can upload only to own folder; ONLY admins can read/view
create policy "Customers upload own payment proofs"
  on storage.objects for insert
  with check (
    bucket_id = 'payment-proofs'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Only admins read payment proofs"
  on storage.objects for select
  using (
    bucket_id = 'payment-proofs'
    and public.is_admin(auth.uid())
  );

-- ============================================================================
-- 13. Explicit Role Privileges (Required when schema default grants are restricted)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on public.categories, public.products, public.product_images, public.store_settings to anon;
grant select, insert, update, delete on public.categories, public.products, public.product_images to authenticated;
grant select, update on public.store_settings to authenticated;
grant select on public.admin_users to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant select on public.orders, public.order_items, public.payment_submissions, public.order_status_history to authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

grant execute on function public.is_admin(uuid) to anon, authenticated;
grant execute on function public.create_order_atomic(
  uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb, text, text
) to authenticated;
grant execute on function public.admin_verify_payment(uuid, uuid, text) to authenticated;
grant execute on function public.admin_reject_payment(uuid, uuid, text) to authenticated;
grant execute on function public.admin_update_order_status(uuid, uuid, text, boolean, text) to authenticated;

-- ============================================================================
-- 14. Customer Help & Support Queries
-- ============================================================================
create table if not exists public.support_queries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text,
  phone text,
  subject text not null default 'General Query',
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_support_queries_updated_at
  before update on public.support_queries
  for each row execute function public.set_updated_at();

create index if not exists idx_support_queries_status_created
  on public.support_queries(status, created_at desc);

alter table public.support_queries enable row level security;

create policy "Anyone can submit a support query"
  on public.support_queries for insert
  with check (length(trim(name)) >= 2 and length(trim(message)) >= 5);

create policy "Admins manage support queries"
  on public.support_queries for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

grant insert on public.support_queries to anon, authenticated;
grant select, update on public.support_queries to authenticated;

