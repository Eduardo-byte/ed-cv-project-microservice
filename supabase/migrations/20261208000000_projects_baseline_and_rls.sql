-- =============================================================
-- Schema: public.projects
-- Description: Non-destructive baseline matching all 17 live columns,
--              indexes, GIN tech index, URL scheme checks & strict RLS.
--              Preserves all existing live rows untouched.
-- =============================================================

create table if not exists public.projects (
  id uuid default gen_random_uuid() primary key,
  title varchar(255) not null,
  description text not null,
  project_type varchar(20) not null check (project_type in ('company', 'personal', 'freelance')),
  status varchar(20) not null default 'planned' check (status in ('completed', 'in_progress', 'planned', 'archived')),
  technologies text[] default '{}',
  features text[] default '{}',
  metrics jsonb default '{}'::jsonb,
  start_date date,
  end_date date,
  github_url text,
  live_url text,
  image_url text,
  priority integer default 50 check (priority >= 0 and priority <= 100),
  is_featured boolean default false,
  created_at timestamptz default timezone('utc'::text, now()),
  updated_at timestamptz default timezone('utc'::text, now())
);

-- Keep updated_at synced automatically
create or replace trigger update_projects_updated_at
  before update on public.projects
  for each row execute procedure public.update_updated_at_column();

-- Performance indexes for filtering, ordering & tech-stack search
create index if not exists idx_projects_project_type on public.projects (project_type);
create index if not exists idx_projects_status on public.projects (status);
create index if not exists idx_projects_is_featured on public.projects (is_featured);
create index if not exists idx_projects_created_at on public.projects (created_at desc);
create index if not exists idx_projects_priority on public.projects (priority desc);
create index if not exists idx_projects_start_date on public.projects (start_date);
create index if not exists idx_projects_end_date on public.projects (end_date);
create index if not exists idx_projects_type_status on public.projects (project_type, status);
create index if not exists idx_projects_featured_priority on public.projects (is_featured, priority desc, created_at desc);
create index if not exists idx_projects_status_date on public.projects (status, created_at desc);
create index if not exists idx_projects_technologies_gin on public.projects using gin (technologies);

-- Kernel-level URL scheme safety checks (blocks javascript: / data: XSS URLs)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_projects_github_url_scheme'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint chk_projects_github_url_scheme
      check (github_url is null or github_url = '' or github_url ~* '^https?://');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_projects_live_url_scheme'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint chk_projects_live_url_scheme
      check (live_url is null or live_url = '' or live_url ~* '^https?://');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_projects_image_url_scheme'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint chk_projects_image_url_scheme
      check (image_url is null or image_url = '' or image_url ~* '^https?://');
  end if;
end $$;

-- Row-Level Security & least-privilege grants
alter table public.projects enable row level security;

revoke all on public.projects from anon, authenticated;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
grant all on public.projects to service_role;

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects" on public.projects
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects" on public.projects
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects" on public.projects
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects" on public.projects
  for delete to authenticated
  using (public.is_admin());
