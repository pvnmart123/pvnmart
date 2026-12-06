-- ============================================================================
-- 0002: Explicit PostgreSQL Privileges for anon, authenticated & service_role
-- Keeps all RLS policies in force while allowing PostgREST & RPC access.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Public catalog & storefront settings (RLS enforces active/visible rows & admin writes)
grant select on public.categories, public.products, public.product_images, public.store_settings to anon;
grant select, insert, update, delete on public.categories, public.products, public.product_images to authenticated;
grant select, update on public.store_settings to authenticated;

-- Admin roster check (RLS enforces own row or active admin)
grant select on public.admin_users to authenticated;

-- Customer profiles & addresses (RLS enforces own rows or admin)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;

-- Orders & payment audit records (read-only for owner/admin; mutations strictly via security-definer RPCs)
grant select on public.orders, public.order_items, public.payment_submissions, public.order_status_history to authenticated;

-- Newsletter
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;

-- Sequences (if any serial/identity sequences exist)
grant usage, select on all sequences in schema public to anon, authenticated;

-- Security-definer / RLS helper RPC execution grants
grant execute on function public.is_admin(uuid) to anon, authenticated;
grant execute on function public.create_order_atomic(
  uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb, text, text
) to authenticated;
grant execute on function public.admin_verify_payment(uuid, uuid, text) to authenticated;
grant execute on function public.admin_reject_payment(uuid, uuid, text) to authenticated;
grant execute on function public.admin_update_order_status(uuid, uuid, text, boolean, text) to authenticated;

