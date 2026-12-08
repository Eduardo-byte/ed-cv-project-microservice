---
name: supabase-migration
description: Use when a repository needs a new table, column, enum, index, or RLS policy — schema changes are made via versioned SQL migrations in AA/supabase/migrations, never at runtime from the backend.
---

# Create a Supabase schema migration

The backend never creates or alters schema at runtime. Every schema change
is a versioned SQL file under `../supabase/migrations` (relative to this
backend project — i.e. `AA/supabase/migrations`), applied with the Supabase
CLI. Read the "Database migrations" section of `AGENTS.md` first.

## Steps

1. **Create the file** — copy `resources/migration.example.sql` into
   `../supabase/migrations` (relative to this backend project, i.e.
   `AA/supabase/migrations`) under a name of the form
   `YYYYMMDDHHMMSS_short_description.sql`, using the current UTC timestamp
   (`date -u +%Y%m%d%H%M%S`) and a lowercase snake_case description (e.g.
   `20260708123045_create_products_table.sql`).

   Ordering is what the timestamp is for, so never reuse or hand-edit an
   existing file's timestamp.

2. **Write the schema** following `resources/migration.example.sql` and the
   existing migrations (`20260615000000_create_users_table.sql` is the
   reference). House rules:
   - Tables live in the `public` schema, lowercase `snake_case`, plural
     names (`products`, `notifications`).
   - `uuid` primary keys (`gen_random_uuid()` or a `references auth.users`
     id for user-owned profiles).
   - `timestamptz` timestamps defaulting to UTC:
     `default timezone('utc'::text, now()) not null`.
   - Postgres `enum` types for closed value sets — and mirror the same set
     in the DTO's `@IsIn([...])` so DB and API can't drift.
   - Foreign keys use `references ... on delete cascade` for ownership
     relations.
   - Add an index for every column the repository will filter or join on
     (e.g. the `user_id` FK) — don't rely on Postgres to guess.

3. **Security is part of the schema, not an afterthought**:
   - `alter table ... enable row level security;` on every table, always.
   - `grant all on public.<table> to service_role;` — the NestJS backend
     connects as `service_role` and bypasses RLS; the grants are what let
     it operate.
   - Explicit, least-privilege RLS policies for `authenticated` users
     (typically `using (auth.uid() = user_id)`); never a blanket
     `using (true)` policy, and no policy at all for tables the frontend
     should never touch directly (backend-only tables stay locked down —
     RLS enabled with no `authenticated` policies).

4. **Apply and verify locally** (Supabase CLI runs from `AA/`):

   ```bash
   supabase db reset          # replays all migrations on the local stack
   # or, to apply only new ones:
   supabase migration up
   ```

5. **Keep the backend in sync** — add/update the domain mapper for any new
   `snake_case` columns (camelCase on the DTO side), and follow the
   `nestjs-supabase-integration` skill for the repository changes that
   consume the new schema.

## Rules

- **Never edit an applied migration.** Fix mistakes with a new migration
  (e.g. `..._fix_products_status_default.sql`).
- One logical change per migration file — a reviewer should understand it
  from its filename.
- Keep migrations idempotent where cheap (`create table if not exists`,
  `create or replace function`), matching the existing files' style.
- No data backfills mixed silently into schema migrations — if a backfill
  is needed, make it its own clearly named migration.
- No secrets or environment-specific values inside migration SQL.
