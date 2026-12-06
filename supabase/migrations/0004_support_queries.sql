-- ============================================================================
-- 0004: Customer Help / Support Queries Table & Admin Access Policies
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

drop trigger if exists trg_support_queries_updated_at on public.support_queries;
create trigger trg_support_queries_updated_at
  before update on public.support_queries
  for each row execute function public.set_updated_at();

create index if not exists idx_support_queries_status_created
  on public.support_queries(status, created_at desc);

alter table public.support_queries enable row level security;

drop policy if exists "Anyone can submit a support query" on public.support_queries;
create policy "Anyone can submit a support query"
  on public.support_queries for insert
  with check (length(trim(name)) >= 2 and length(trim(message)) >= 5);

drop policy if exists "Admins manage support queries" on public.support_queries;
create policy "Admins manage support queries"
  on public.support_queries for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

grant insert on public.support_queries to anon, authenticated;
grant select, update on public.support_queries to authenticated;
grant all privileges on public.support_queries to service_role;

