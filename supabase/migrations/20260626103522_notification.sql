-- =============================================================
-- Schema: public
-- Description: Per-user notifications table with indexes & RLS
-- =============================================================

do $$
begin
  create type public.notification_type as enum ('info', 'warning', 'success');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  type public.notification_type default 'info'::public.notification_type not null,
  title text not null,
  message text not null,
  read boolean default false not null,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

create index if not exists idx_notifications_user_id
  on public.notifications (user_id, created_at desc);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id)
  where read = false;

alter table public.notifications enable row level security;

-- Lock down anonymous access; NestJS connects via service_role
revoke all on public.notifications from anon;
grant all on public.notifications to service_role;
grant select, insert, update, delete on public.notifications to authenticated;

drop policy if exists "Users can read own notifications" on public.notifications;
create policy "Users can read own notifications" on public.notifications
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications" on public.notifications
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Only Admins can insert notifications" on public.notifications;
create policy "Only Admins can insert notifications" on public.notifications
  for insert to authenticated
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role = 'admin'::public.user_role
    )
  );

drop policy if exists "Admins can delete notifications" on public.notifications;
create policy "Admins can delete notifications" on public.notifications
  for delete to authenticated
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role = 'admin'::public.user_role
    )
  );
