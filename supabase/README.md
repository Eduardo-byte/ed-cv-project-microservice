# Supabase Setup & Versioned Migrations

This directory owns the PostgreSQL 17 database schema, triggers, grants, and Row-Level Security (RLS) policies for the **CV & Portfolio Platform** (`ed-cv-project-microservice` + `ed_cv_project`).

Linked remote project: `nmjrcisatahrigxedumx` (preserved in `supabase/.temp/`).

## Migration Order (`supabase/migrations/`)

1. `20260615000000_create_users_table.sql` — Creates `public.users`, `user_role`, `user_status`, RLS, `service_role` grant, and `auth.users` sync triggers.
2. `20260626103522_notification.sql` — Creates `public.notifications`, `notification_type`, indexes, RLS, and least-privilege user/admin policies.
3. `20260831000000_harden_user_roles.sql` — Hardens `handle_new_user()` against client-side role injection, restricts `authenticated` updates to profile columns only, introduces non-recursive `public.is_admin()`, and safely backfills any existing `auth.users` rows.
4. `20261208000000_projects_baseline_and_rls.sql` — Idempotent baseline matching all 17 live `public.projects` columns, performance & GIN (`technologies`) indexes, `http(s)://` URL scheme checks, `updated_at` trigger, and strict RLS (`anon`/`authenticated` read-only, `admin` write).

## Common Commands

Run from `ed-cv-project-microservice/`:

```bash
# Inspect remote migration state
supabase migration list --remote

# Preview pending SQL without applying
supabase db push --dry-run

# Apply pending migrations to the linked remote database
supabase db push

# Local Docker development (optional)
supabase start
supabase db reset
```

> Never edit an already-applied migration. Always create a new timestamped SQL file for schema updates.
