-- =============================================================
-- Schema: public
-- Description: <what this migration adds and why>
-- =============================================================

-- Enum for closed value sets (mirror the same values in the DTO's @IsIn)
create type product_status as enum ('active', 'inactive');

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  status product_status default 'active'::product_status not null,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- Index every column the repository filters or joins on
create index if not exists products_user_id_idx on public.products (user_id);

-- Row-Level Security: always enabled
alter table public.products enable row level security;

-- The NestJS backend connects as service_role (bypasses RLS; needs grants)
grant all on public.products to service_role;

-- Least-privilege policies for direct frontend access via authenticated
-- users. Omit these entirely for backend-only tables (RLS enabled with no
-- policies = locked down).
create policy "Allow users to read their own products" on public.products
  for select to authenticated
  using (auth.uid() = user_id);

create policy "Allow users to update their own products" on public.products
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
