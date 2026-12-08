# Database & Authentication Security Architecture

All tables in `public` enforce PostgreSQL Row-Level Security (RLS) and explicit least-privilege role grants.

## Role & Privilege Model

| Table | `anon` | `authenticated` | `service_role` (NestJS) |
| :--- | :--- | :--- | :--- |
| `public.users` | No access (`REVOKE ALL`) | `SELECT` own row (or all rows if `public.is_admin()`); `UPDATE` strictly `(first_name, last_name, phone_number)` on own row | Full access (`GRANT ALL`) |
| `public.notifications` | No access (`REVOKE ALL`) | `SELECT` & `UPDATE` own notifications; `INSERT` & `DELETE` strictly when `public.is_admin()` | Full access (`GRANT ALL`) |
| `public.projects` | `SELECT` only (public portfolio) | `SELECT` all; `INSERT`, `UPDATE`, `DELETE` strictly when `public.is_admin()` | Full access (`GRANT ALL`) |

## Key Hardening Measures

1. **Zero Client Role Injection:** `public.handle_new_user()` ignores `raw_user_meta_data` for `role` and `status`, always creating new signups as `'user'` / `'pending'`. Elevated roles are assigned solely via the backend (`service_role`) or direct SQL admin promotion.
2. **Column-Level Update Restriction:** `REVOKE UPDATE ON public.users FROM authenticated` followed by `GRANT UPDATE (first_name, last_name, phone_number)` blocks self-escalation via PostgREST `PATCH`.
3. **Non-Recursive Admin Check (`public.is_admin()`):** Declared `SECURITY DEFINER STABLE SET search_path = public`, executable only by `authenticated` and `service_role`.
4. **Fixed `search_path` on All Functions:** Every trigger and helper function explicitly pins `SET search_path = public` to prevent search-path hijacking.
5. **Database-Level URL Scheme Validation:** `public.projects` enforces `http(s)://` scheme checks on `github_url`, `live_url`, and `image_url`, blocking `javascript:` / `data:` XSS URLs at storage time.
6. **Backend Verification:** NestJS `AuthGuard` verifies Supabase JWTs against `${SUPABASE_URL}/auth/v1/.well-known/jwks.json` (`ES256`/`RS256`), and `RolesGuard` reads the authoritative role from `public.users`, never from client-editable JWT metadata.
