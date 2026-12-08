-- =============================================================
-- Schema: public.contact_messages
-- Description: Stores portfolio contact form submissions with
--              delivery status and strict admin-only RLS.
-- =============================================================

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  ip_address text,
  user_agent text,
  email_delivered boolean not null default false,
  delivery_provider text not null default 'none',
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_contact_messages_created_at
  on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

-- Never allow anonymous or non-admin direct table access; backend uses service_role
revoke all on public.contact_messages from anon, authenticated;
grant all on public.contact_messages to service_role;
grant select, delete on public.contact_messages to authenticated;

drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages" on public.contact_messages
  for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins can delete contact messages" on public.contact_messages;
create policy "Admins can delete contact messages" on public.contact_messages
  for delete to authenticated
  using (public.is_admin());
