-- =============================================================
-- Hardening of user roles, column-level update grants,
-- non-recursive public.is_admin() helper, and safe auth backfill
-- =============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Every new account starts as a pending user. Elevated roles are set
  -- afterwards by the backend (service_role), never by the signup payload.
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

-- Non-recursive admin helper for RLS policies across all tables
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and role = 'admin'::public.user_role
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, service_role;

-- Invert table-level update grant so users can only edit safe profile fields
revoke update on public.users from authenticated;
grant update (first_name, last_name, phone_number) on public.users to authenticated;

-- Allow admins to read all user profiles without policy recursion
drop policy if exists "Admins can read all profiles" on public.users;
create policy "Admins can read all profiles" on public.users
  for select to authenticated
  using (public.is_admin());

-- Upgrade notifications admin policies to use public.is_admin()
drop policy if exists "Only Admins can insert notifications" on public.notifications;
create policy "Only Admins can insert notifications" on public.notifications
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can delete notifications" on public.notifications;
create policy "Admins can delete notifications" on public.notifications
  for delete to authenticated
  using (public.is_admin());

-- Safely backfill any pre-existing auth.users rows into public.users
insert into public.users (id, first_name, last_name, phone_number, email, role, status)
select
  au.id,
  coalesce(au.raw_user_meta_data->>'first_name', ''),
  coalesce(au.raw_user_meta_data->>'last_name', ''),
  au.raw_user_meta_data->>'phone_number',
  au.email,
  'user'::public.user_role,
  case
    when au.last_sign_in_at is not null then 'active'::public.user_status
    else 'pending'::public.user_status
  end
from auth.users au
where au.email is not null
on conflict (id) do nothing;
