-- =============================================================
-- Schema: public
-- Description: User profiles, auth sync triggers, and baseline RLS
-- =============================================================

do $$
begin
  create type public.user_role as enum ('admin', 'viewer', 'user');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.user_status as enum ('active', 'pending');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.users (
  id uuid references auth.users on delete cascade primary key,
  first_name text not null default '',
  last_name text not null default '',
  phone_number text,
  email text unique not null,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null,
  role public.user_role default 'user'::public.user_role not null,
  status public.user_status default 'pending'::public.user_status not null
);

alter table public.users enable row level security;

-- Lock down anonymous access; NestJS connects via service_role
revoke all on public.users from anon;
grant all on public.users to service_role;
grant select, update on public.users to authenticated;

drop policy if exists "Allow users to read their own profile" on public.users;
create policy "Allow users to read their own profile" on public.users
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Allow users to update their own profile" on public.users;
create policy "Allow users to update their own profile" on public.users
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Syncs new auth.users to public.users on registration (hardened further in 20260831000000)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, first_name, last_name, phone_number, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    new.raw_user_meta_data->>'phone_number',
    new.email,
    'user'::public.user_role,
    'pending'::public.user_status
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Automatically updates updated_at on every update (pinned search_path)
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace trigger set_updated_at
  before update on public.users
  for each row execute procedure public.update_updated_at_column();

create or replace function public.handle_updated_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.users
  set
    email = new.email,
    first_name = coalesce(new.raw_user_meta_data->>'first_name', first_name),
    last_name = coalesce(new.raw_user_meta_data->>'last_name', last_name),
    phone_number = coalesce(new.raw_user_meta_data->>'phone_number', phone_number)
  where id = new.id;
  return new;
end;
$$;

create or replace trigger on_auth_user_updated
  after update on auth.users
  for each row
  when (old.email is distinct from new.email or old.raw_user_meta_data is distinct from new.raw_user_meta_data)
  execute procedure public.handle_updated_user();

-- Marks the user as 'active' on their first login
create or replace function public.handle_first_login()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.users
  set status = 'active'::public.user_status
  where id = new.id
    and status = 'pending'::public.user_status;
  return new;
end;
$$;

create or replace trigger on_auth_user_first_login
  after update on auth.users
  for each row
  when (old.last_sign_in_at is null and new.last_sign_in_at is not null)
  execute procedure public.handle_first_login();
