# Backend Completed Tasks Log (`ed-cv-project-microservice`)

Chronological log of completed backend and database milestones for the CV & Portfolio Platform v2 rebuild.

---

## 2026-12-08 — Phase 1 (Milestones 1.1 & 1.2): Supabase Config, Security Docs & Hardened Non-Destructive Migrations

### What Changed
- Added Supabase CLI configuration and security documentation under `supabase/` while preserving the existing remote project link (`supabase/.temp/` → `nmjrcisatahrigxedumx`):
  - `supabase/config.toml` (PostgreSQL 17, auth redirect URLs for localhost & Render production, updated v3 `auth.email.enabled` / `auth.sms.enabled` syntax)
  - `supabase/INSTRUCTIONS.md`, `supabase/README.md`, `supabase/SECURITY.md`
- Created 4 idempotent, non-destructive versioned SQL migrations under `supabase/migrations/`:
  1. `supabase/migrations/20260615000000_create_users_table.sql` — `public.users`, `user_role`, `user_status`, RLS enabled, `REVOKE ALL FROM anon`, `service_role` grants, and `auth.users` sync triggers with pinned `search_path = public`.
  2. `supabase/migrations/20260626103522_notification.sql` — `public.notifications`, `notification_type`, performance & partial unread indexes, RLS enabled, `REVOKE ALL FROM anon`, and user/admin policies.
  3. `supabase/migrations/20260831000000_harden_user_roles.sql` — Hardens `handle_new_user()` against client metadata role injection, restricts `authenticated` updates to `(first_name, last_name, phone_number)`, introduces non-recursive `SECURITY DEFINER` `public.is_admin()`, upgrades notification policies, and safely backfills any existing `auth.users` rows (`ON CONFLICT DO NOTHING`).
  4. `supabase/migrations/20261208000000_projects_baseline_and_rls.sql` — Non-destructive baseline matching all 17 live `public.projects` columns, performance + GIN (`technologies`) indexes, `updated_at` trigger, `http(s)://` URL scheme `CHECK` constraints (`github_url`, `live_url`, `image_url`), and strict RLS (`anon`/`authenticated` `SELECT`-only, `public.is_admin()` `INSERT`/`UPDATE`/`DELETE`).

### Verification Performed
- Ran `supabase db push --remote --dry-run` against linked project `nmjrcisatahrigxedumx`: exited with code `0`, zero warnings, detected all 4 migrations cleanly without modifying live data yet (live push executes in Phase 7).
- Verified `supabase/.temp/` remained completely untouched and existing live `public.projects` (6 rows) was not altered.

### Frontend Impact
- None yet. Existing frontend continues reading the live `public.projects` table unchanged until Phase 2–4 rebuild the API and UI and Phase 7 pushes the migrations.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Open the existing portfolio website in your browser (locally via `npm run dev` in `ed_cv_project` at `http://localhost:5173`, or your live Render URL `https://ed-cv-project.onrender.com`).
2. Click **Projects** in the top navigation bar (or go directly to `/projects`).
3. Confirm that all **6 existing live projects** still load and display normally with no errors — proving Phase 1 was 100% non-destructive to your live database.
4. *(Upcoming in Phase 7 after migrations are pushed)* Once pushed and the rebuilt frontend is live, you will verify on the frontend that:
   - Any visitor (logged out) can browse `/projects` normally (`anon` `SELECT` policy),
   - A standard logged-in non-admin user cannot create, edit, or delete projects, and
   - Signing in as an `admin` user unlocks `/dashboard/projects` CRUD and `/dashboard` notifications backed by the new `users`, `notifications`, and `projects` RLS policies.

---

## 2026-12-08 — Phase 2 (Milestone 2.1): Rebuild Backend Scaffold on NestJS 11 Template

### What Changed
- Replaced legacy Express files (`server.js`, `cluster.js`, `routes/`, `config/`, `middleware/`, `repositories/`, `services/`, `validators/`, `scripts/`, `database/`, `logs/`) in `ed-cv-project-microservice` with the Olivia **NestJS 11 + TypeScript** template while preserving `.git/`, `.env`, `.github/workflows/health-monitor.yml`, `LICENSE`, `supabase/`, and `docs/`.
- Added core template modules and infrastructure:
  - `src/main.ts` — Global prefix `api/v1`, Helmet security headers, strict multi-origin CORS via `FRONTEND_URL`, global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), global `AllExceptionsFilter`, listening on `PORT ?? 3001`.
  - `src/app.module.ts` — `ThrottlerModule` (100 req/min global `APP_GUARD`), `ConfigModule`, `SupabaseModule`, `AuthModule`, `UserModule`, `NotificationModule`.
  - `src/auth/*` — Supabase JWKS `AuthGuard`, `RolesGuard`, `@Public()`, `@Roles()`.
  - `src/controllers/user/`, `src/services/user/` (with multi-origin-safe primary `FRONTEND_URL` parsing for invite redirects), `src/repositories/user/`, `src/mappers/user/`, `src/models/user.dto.ts`, `src/exceptions/user/`, `src/module/user/`.
  - `src/controllers/notification/`, `src/services/notification/`, `src/repositories/notification/`, `src/mappers/notification/`, `src/models/notification.dto.ts`, `src/exceptions/notification/`, `src/module/notification/`.
  - `AGENTS.md`, `.agents/skills/`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `jest.config.ts`, `test/jest-e2e.json` (added `src/` path mapper + `jose` ESM transform ignore), `test/app.e2e-spec.ts`.
- Updated `package.json` (v2.0.0 with NestJS 11 + `nodemailer` + `@types/nodemailer` + Render-compatible `start:prod`/`prod` scripts), `.env.example`, and `.gitignore`.

### Verification Performed
- `npm install`: installed cleanly.
- `npm run build` (`nest build`): compiled cleanly to `dist/main.js` with 0 errors.
- `npm test` (`jest`): **2 test suites passed, 6 tests passed** (`user.controller.spec.ts`, `user.service.spec.ts`).
- `npm run test:e2e`: **1 test suite passed, 1 test passed** (`app.e2e-spec.ts` verifying `GET /api/v1/users/me` rejects unauthenticated requests with `401 Unauthorized`).

### Frontend Impact
- **Breaking (temporary until Milestones 2.2 & 2.3 complete):** The legacy Express `/api/v1/projects`, `/api/v1/contact`, and `/api/v1/health` routes have been removed as part of swapping the server framework to NestJS 11 and will be re-implemented cleanly in Milestones 2.2 (`health` + `contact`) and 2.3 (`project`).
- The new `/api/v1/users/*` and `/api/v1/notification` endpoints are now available for the rebuilt frontend's Auth & Admin Dashboard (Phases 3–5).

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Ensure your local backend `.env` has `FRONTEND_URL=http://localhost:5173` and `SUPABASE_KEY` (your Supabase `service_role` key), then start the backend with `npm run start:dev` in `ed-cv-project-microservice`.
2. Open your browser (or DevTools Network tab) and visit `http://localhost:3001/api/v1/users/me` without logging in — you should see `{"statusCode":401,"message":"Authentication token is missing"}`, confirming the global security guard is active.
3. Because `/api/v1/projects` and `/api/v1/contact` are rebuilt in the next two milestones (2.2 and 2.3), opening `/projects` on the old local frontend against `localhost:3001` will temporarily show a friendly error toast until Milestone 2.3 restores `/api/v1/projects`. (Your live deployed Render backend & live frontend remain unaffected until you push to GitHub.)

---

## 2026-12-08 — Phase 2 (Milestone 2.2): `health` & `contact` NestJS Vertical Slices

### What Changed
- Built the **`contact`** vertical slice strictly following `AGENTS.md` ("one file, one folder"):
  - `src/models/contact.dto.ts` + `src/models/contact.dto.spec.ts` (`SendContactDto` with `class-validator` rules, whitespace trimming, email lowercasing, and plain-English messages)
  - `src/exceptions/contact/contact.exception.ts`
  - `src/services/contact/contact.service.ts` + `src/services/contact/contact.service.spec.ts` (Nodemailer Gmail SMTP configured via `ConfigService`, full HTML entity escaping preventing email HTML injection, plain-text fallback, masked-email logging, `verifyConnection()` health probe)
  - `src/controllers/contact/contact.controller.ts` + `src/controllers/contact/contact.controller.spec.ts` (`@Public()`, `POST /api/v1/contact`, `@HttpCode(200)`, `@Throttle({ default: { ttl: 900000, limit: 5 } })`)
  - `src/module/contact/contact.module.ts`
- Built the **`health`** vertical slice:
  - `src/models/health.dto.ts`
  - `src/exceptions/health/health.exception.ts`
  - `src/repositories/health/health.repository.ts` + `src/repositories/health/health.repository.spec.ts` (lightweight Supabase `projects` `select('id').limit(1)` probe)
  - `src/services/health/health.service.ts` + `src/services/health/health.service.spec.ts` (`healthy` / `degraded` / `unhealthy` 503 logic, readiness probe, liveness probe, uptime formatting)
  - `src/controllers/health/health.controller.ts` + `src/controllers/health/health.controller.spec.ts` (`@Public()`, `GET /api/v1/health`, `/health/ready`, `/health/live`)
  - `src/module/health/health.module.ts`
- Registered `ContactModule` and `HealthModule` in `src/app.module.ts` and expanded `test/app.e2e-spec.ts` to verify public `/api/v1/health/live` access (`200`) and `/api/v1/contact` validation (`400`).

### Verification Performed
- `npm run build` (`nest build`): passed with 0 errors.
- `npm test` (`jest`): **8 test suites passed, 31 tests passed**.
- `npm run test:e2e`: **1 test suite passed, 3 tests passed**.

### Frontend Impact
- The Home page's **Contact Form** (`POST /api/v1/contact`) and the GitHub Actions health monitor (`GET /api/v1/health/live`) are now fully restored on NestJS 11 with stricter validation and HTML-escaped email output.
- The frontend `projects` page still awaits Milestone 2.3 (`ProjectModule`).

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Start the backend (`npm run start:dev` in `ed-cv-project-microservice` with `FRONTEND_URL=http://localhost:5173`, `SUPABASE_KEY`, `EMAIL_USER`, `EMAIL_PASS`) and the frontend (`npm run dev` in `ed_cv_project`).
2. **Test Health Endpoints in Browser:** Visit `http://localhost:3001/api/v1/health/live` and `http://localhost:3001/api/v1/health` in a browser tab — you should see JSON showing `"status": "alive"` and `"status": "healthy"` (or `"degraded"` if SMTP credentials aren't set locally) without needing to log in.
3. **Test Contact Form Validation on the Frontend:**
   - Open `http://localhost:5173` and scroll to the **Let's Connect** contact section.
   - Try submitting a very short message (under 10 characters) or an invalid email — you should see a clear, plain-English validation error message and no email is sent.
4. **Test Successful Contact Submission on the Frontend:**
   - Enter a valid **Name**, **Email**, optional **Subject**, and a **Message** (10+ characters), then click **Send Message**.
   - Confirm a green success toast appears, the form clears, and you receive the formatted contact email in your `EMAIL_USER` inbox with any `<` / `>` characters safely rendered as plain text.
5. **Test Rate Limiting (Optional):** Submitting more than 5 contact messages within 15 minutes should return HTTP `429 Too Many Requests` and surface an error toast on the form.

---

## 2026-12-08 — Phase 2 (Milestone 2.3): `project` Vertical Slice (Public Reads + `@Roles('admin')` CRUD)

### What Changed
- Implemented the full **`project`** vertical slice in `ed-cv-project-microservice` strictly following `AGENTS.md`, `nestjs-crud-domain`, `nestjs-supabase-integration`, and `nestjs-role-guard`:
  - `src/models/project.dto.ts` + `src/models/project.dto.spec.ts` (`ProjectDto`, `ProjectStatsDto`, `CreateProjectDto`, `UpdateProjectDto`, `ProjectQueryDto`, `ProjectSearchQueryDto`, strict `http(s)://` URL validation, literal constants `PROJECT_TYPES` & `PROJECT_STATUSES`)
  - `src/mappers/project/project.mapper.ts` + `src/mappers/project/project.mapper.spec.ts` (pure snake_case `ProjectEntity` ↔ camelCase `ProjectDto` mapping covering all 17 live `public.projects` columns + `toInsertRow` / `toUpdateRow`)
  - `src/exceptions/project/project.exception.ts`
  - `src/repositories/project/project.repository.ts` + `src/repositories/project/project.repository.spec.ts` (typed `SupabaseClient`, single private `toException()` helper, `.maybeSingle()` lookups, PostgREST `.or()` filter delimiter sanitization on search, priority-desc + created_at-desc sorting, full CRUD + stats)
  - `src/services/project/project.service.ts` + `src/services/project/project.service.spec.ts`
  - `src/controllers/project/project.controller.ts` + `src/controllers/project/project.controller.spec.ts`:
    - Public reads (`@Public()`): `GET /api/v1/projects`, `/featured`, `/stats`, `/search`, `/type/:type`, `/:id` (`ParseUUIDPipe`)
    - Admin CRUD (`AuthGuard` + `@Roles('admin')`): `POST /api/v1/projects`, `PATCH /api/v1/projects/:id`, `DELETE /api/v1/projects/:id`
  - `src/module/project/project.module.ts` registered in `src/app.module.ts`.
- Added `test/project.e2e-spec.ts` proving real guard enforcement end-to-end (`200` public read, `401` missing token, `403` non-admin token, `400` `javascript:` XSS URL rejection, `201`/`200` admin create/delete).

### Verification Performed
- `npm run build` (`nest build`): passed with 0 errors.
- `npm test` (`jest`): **13 test suites passed, 56 tests passed**.
- `npm run test:e2e`: **2 test suites passed, 8 tests passed**.

### Frontend Impact
- `GET /api/v1/projects` now returns a clean camelCase `ProjectDto[]` array directly (no client-exposed `x-api-key` required), matching the upcoming Phase 3–5 React 19 + TypeScript frontend contract (`services/projects.service.ts` + `src/types/project.type.ts`).
- Note: The legacy JS frontend (`ed_cv_project` pre-Phase 3) expected `{ success: true, data: [...] }` with snake_case `project_type`; Phases 3 & 4 will rebuild the frontend onto the clean `ProjectDto[]` contract immediately next.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Start the NestJS backend (`npm run start:dev` in `ed-cv-project-microservice` with `SUPABASE_URL`, `SUPABASE_KEY`, and `FRONTEND_URL=http://localhost:5173` configured in `.env`).
2. **Test Public Portfolio Reads in Browser:**
   - Open `http://localhost:3001/api/v1/projects` in a browser tab — you should see a JSON list of all your live projects with camelCase fields (`projectType`, `isFeatured`, `startDate`, `githubUrl`) without logging in or passing any API key.
   - Visit `http://localhost:3001/api/v1/projects/stats` — you should see totals broken down by status (`completed`, `inProgress`, `planned`, `archived`) and type (`company`, `personal`, `freelance`).
   - Visit `http://localhost:3001/api/v1/projects/featured` and `http://localhost:3001/api/v1/projects/search?q=Olivia` to confirm filtering and search return matching projects immediately.
3. **Test Full Frontend UI Integration (Phases 3–5):**
   - Once Phase 3–5 rebuild the frontend UI, visiting `/projects` will render every project card with type/status/search filters and safe links, and signing in as an admin at `/auth/login` will let you create, edit, feature, and delete projects at `/dashboard/projects` (while non-admin users receive `403 Forbidden` if they attempt write calls).

---

## 2026-12-08 — Phase 2 Hotfix: Backend `.env` Load Order & Clear Startup Diagnostics

### What Changed
- Updated `src/main.ts` to read `FRONTEND_URL`, `PORT`, and `NODE_ENV` through `app.get(ConfigService)` after `NestFactory.create(AppModule)` so `.env` is always loaded before startup validation.
- Updated `src/db/supabase.connection.ts` to accept `SUPABASE_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) and throw a specific error naming which variable is missing.

### Verification Performed
- `npm run build && npm test && npm run test:e2e`: **13 unit suites (56 tests) + 2 e2e suites (8 tests) passed**, 0 build errors.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Add `SUPABASE_KEY=<your Supabase service_role key>` to `ed-cv-project-microservice/.env` (from Supabase Dashboard → Project Settings → API → `service_role`).
2. Run `npm run start:dev` in `ed-cv-project-microservice` and confirm NestJS boots cleanly on port `3001` with zero startup errors.
3. Open `http://localhost:3001/api/v1/health/live` and `http://localhost:3001/api/v1/projects` in your browser to confirm live JSON responses.

---

## 2026-12-08 — Phase 2 Live Boot Fix: `tsconfig.build.json` Output Path & Local `.env` Sync

### What Changed
- Excluded `jest.config.ts` in `tsconfig.build.json` so `nest build` emits `dist/main.js` directly (fixing `node dist/main` / `npm run start:prod` / Render production boot, which previously emitted under `dist/src/main.js`).
- Synced `SUPABASE_KEY` (`service_role`) and `FRONTEND_URL` into local `ed-cv-project-microservice/.env`, and synced `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` (`anon`), and `VITE_BACKEND_URL=http://localhost:3001/api/v1` into local `ed_cv_project/.env` using the linked Supabase CLI (without printing any secrets).

### Verification Performed
- Rebuilt `ed-cv-project-microservice` (`npm run build`) and confirmed `dist/main.js` emits with relative paths.
- Ran live production boot test (`node dist/main`) against live Supabase (`nmjrcisatahrigxedumx`):
  - `GET /api/v1/health/live` → `200 OK` (`alive`)
  - `GET /api/v1/projects` → `200 OK` (`6` live projects mapped to camelCase)
  - `GET /api/v1/projects/stats` → `200 OK` (`total: 6, completed: 3, inProgress: 3, featured: 6`)
  - `GET /api/v1/users/me` (no token) → `401 Unauthorized` (`Authentication token is missing`)
- Rebuilt `ed_cv_project` (`npm run build`) confirming zero `%VITE_*%` env substitution warnings.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Restart or let `npm run start:dev` in `ed-cv-project-microservice` pick up the updated `.env` — confirm it boots cleanly on port `3001` with zero errors.
2. Visit `http://localhost:3001/api/v1/projects` in your browser and confirm all **6 live projects** render cleanly as JSON.
3. Run `npm run dev` in `ed_cv_project` and open `http://localhost:5173` — confirm the app loads cleanly with zero missing-env errors (and zero CSP warnings in browser DevTools).


---

## 2026-12-08 — High-Priority Auth Hotfix: Support Legacy HS256 & Asymmetric JWKS Tokens in `AuthGuard`

### Root Cause
- The linked Supabase project (`nmjrcisatahrigxedumx`) currently signs access tokens with legacy **HS256** (`https://nmjrcisatahrigxedumx.supabase.co/auth/v1/.well-known/jwks.json` returns `{"keys":[]}`).
- Whenever a user logged in at `/auth/login`, `supabase.auth.signInWithPassword` succeeded, `App.tsx` called `GET /api/v1/users/me` through `authFetch`, NestJS `AuthGuard` rejected the valid HS256 JWT with `401 Unauthorized` (because it only allowed `ES256`/`RS256` against the empty JWKS), and `authFetch` automatically signed the user out and redirected back to `/auth/login`.

### What Changed
- Updated `src/auth/auth.guard.ts`:
  - Preserved local `ES256`/`RS256` JWKS verification as the primary path for asymmetric Supabase keys.
  - Explicitly rejects `alg=none` tokens before verification (preventing algorithm-confusion attacks) and never falls back on expired or invalid-signature asymmetric tokens.
  - Added legacy `HS256` token verification: verifies locally using `SUPABASE_JWT_SECRET` when configured, or falls back to authoritative `supabase.auth.getUser(token)` via injected `@Optional() @Inject('SUPABASE_CLIENT')` so valid Supabase logins work immediately with zero extra env config while still checking signature, expiry, revocation, and `role === 'authenticated'`.
- Documented optional `SUPABASE_JWT_SECRET` in `.env.example`.
- Added `src/auth/auth.guard.spec.ts` (8 unit tests covering `@Public`, missing Bearer, `alg=none` block, `ES256` JWKS pass, expired token rejection without fallback, `HS256` secret pass, `HS256` `supabase.auth.getUser` pass, and invalid `HS256` rejection).

### Verification Performed
- `npm run build` (`nest build`): passed with 0 errors.
- `npm test` (`jest`): **14 test suites passed, 64 tests passed**.
- `npm run test:e2e`: **2 test suites passed, 8 tests passed**.

### Frontend Impact
- Unblocks `/auth/login` immediately in `ed_cv_project` — valid Supabase sessions are no longer signed out by `authFetch`'s 401 handler.
- Note: Until **Phase 7** pushes the `public.users` and `public.notifications` migrations to live Supabase, `/dashboard` will open with default `user` role (and a non-blocking notification load error toast), and full `admin` role + Team Management + live notifications will activate as soon as Phase 7 pushes the migrations.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Restart (or let watch-mode reload) your NestJS backend (`npm run start:dev` in `ed-cv-project-microservice`) and make sure `ed_cv_project` (`npm run dev`) is running on `http://localhost:5173`.
2. Open `http://localhost:5173/auth/login` in your browser.
3. Enter your Supabase email (`edbrito.luis@gmail.com`) and password, then click **Sign In**:
   - Confirm you see the success toast (**"Welcome back! Opening your dashboard."**) and you stay logged in on `http://localhost:5173/dashboard` instead of being bounced back to `/auth/login`.
4. Refresh `/dashboard` (`Cmd+R`) and click **Settings** (`/dashboard/settings`) to confirm your session persists cleanly with zero `401` sign-out redirects and zero CSP errors in DevTools Console.
5. *(Note)* If you see a toast saying notifications could not load yet, that is expected until **Phase 7** pushes the `public.users` and `public.notifications` tables to your live Supabase database.


---

## 2026-12-08 — Phase 6 (Milestones 6.1–6.3): High-Fidelity Pino Logger & Request Tracing Middleware (With Secret Redaction)

### What Changed
- Installed `pino`, `pino-pretty`, `jsonwebtoken`, and dev `@types/jsonwebtoken` in `ed-cv-project-microservice` and added `SERVICE_NAME=ed-cv-project-microservice` and `MAX_LOG_BODY_LENGTH=500` defaults alongside `LOG_LEVEL` in `.env` and `.env.example`.
- Created `src/utils/logger.ts` implementing `logger` and `log` (`info`, `warn`, `warning`, `error`, `debug`) with `pino-pretty` (`colorize: true`, `translateTime: 'SYS:standard'`, `singleLine: false`), automatically skipping worker-thread transport under `NODE_ENV=test` / Jest so test runs exit with zero open handles.
- Created `src/middleware/request-logger.middleware.ts` (`requestLogger`) matching `docs/implement_logger.md` with mandatory `AGENTS.md` security hardening:
  - Generates `requestId` (`crypto.randomUUID()`), propagates `x-correlation-id`, computes response `Duration` in `ms`, resolves HTTP status text via `http.STATUS_CODES`, and truncates payloads exceeding `MAX_LOG_BODY_LENGTH`.
  - Extracts non-sensitive `accountId` (`email`/`sub`/`id` + `role`/`projectPrefix`) before redaction.
  - Redacts `authorization`, `proxy-authorization`, `cookie`, `set-cookie`, `x-api-key`, `x-auth-token`, `apikey` headers and sensitive body fields (`password`, `secret`, `token`, `apiKey`, Bearer JWT strings) to `[REDACTED]`.
- Registered `requestLogger` globally via `AppModule.configure(MiddlewareConsumer)` (`forRoutes('{*path}')`) in `src/app.module.ts` so NestJS parses JSON/`rawBody` prior to tracing `req.body`.
- Created `test/middleware/request-logger.middleware.spec.ts` (4 unit tests covering correlation IDs, `res.send` interception & duration, truncation, header/body redaction, and safe `accountId` extraction).

### Verification Performed
- `npm run build` (`nest build`): passed with 0 errors.
- `npm test` (`jest`): **15 test suites passed, 68 tests passed** (clean exit, zero open handles).
- `npm run test:e2e`: **2 test suites passed, 8 tests passed**.
- **Live Terminal Smoke Test (`PORT=3098 node dist/main`):** Confirmed formatted multi-line `REQUEST BEGIN/END` and `RESPONSE BEGIN/END` blocks on both `GET /api/v1/health/live` (200 OK, `1ms`) and `POST /api/v1/contact` (`accountId: demo@example.com (authenticated)`, `"authorization":"[REDACTED]"`, `"password":"[REDACTED]"`, `Status code: 400`, `2ms`).

### Frontend Impact
- None. All HTTP response payloads, headers, CORS, and status codes are unchanged; the middleware adds structured server-side observability transparently for every frontend request.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Start (or watch-reload) the backend (`npm run start:dev` in `ed-cv-project-microservice`) and keep its terminal visible beside your browser.
2. Open `http://localhost:5173/projects` in Chrome (and click the circular Refresh icon in the filter bar):
   - In the backend terminal, confirm clean multi-line `REQUEST BEGIN / END` and `RESPONSE BEGIN / END` banners appear for `GET /api/v1/projects` and `GET /api/v1/projects/stats` showing `requestId`, `correlationId`, `Status code : 200`, `Duration : <N>ms`, and truncated JSON response bodies.
3. Open `http://localhost:5173/` and submit the Contact Form (or visit `/auth/login` and sign in to `/dashboard`):
   - Confirm the backend terminal traces the `POST /api/v1/contact` body cleanly AND on authenticated calls (like `GET /api/v1/users/me`), confirms `accountId` displays your email/role while `Headers` strictly shows `"authorization":"[REDACTED]"` with zero leaked JWTs or passwords.


---

## 2026-12-08 — Phase 7 (Milestone 7.1): Live Supabase Migration Push, RLS Verification & Admin Promotion

### What Changed
- Pushed all 4 non-destructive hardened SQL migrations to live production Supabase (`nmjrcisatahrigxedumx` — `"Eduardo-byte's Project"`) via `supabase db push --remote --yes`:
  - `20260615000000_create_users_table.sql` (`public.users`, auth signup trigger, `update_updated_at_column`, strict `REVOKE ALL FROM anon`)
  - `20260626103522_notification.sql` (`public.notifications`, unread indexes, RLS)
  - `20260831000000_harden_user_roles.sql` (`public.is_admin()` non-recursive `SECURITY DEFINER` helper, column-level update grants, `auth.users` backfill)
  - `20261208000000_projects_baseline_and_rls.sql` (indexes + GIN `technologies`, `http(s)://` URL `CHECK` constraints, public `SELECT`-only + admin writes RLS)
- Verified all **6 existing live `public.projects` rows** remained completely intact.
- Promoted `edbrito.luis@gmail.com` (`id: 8cd887c4-b398-4e1f-8226-dfd924a824a5`) to `role = 'admin'`, `status = 'active'`, `first_name = 'Eduardo'`, `last_name = 'Brito'` in `public.users` (and synced `auth.users` display metadata), and seeded an initial welcome notification in `public.notifications`.

### Live Security Verification Performed
- `supabase db push --remote --yes`: exited `0`, all 4 migrations applied cleanly.
- Live `anon` RLS probes against `nmjrcisatahrigxedumx`:
  - `anon SELECT public.projects` → **OK (6 rows)**
  - `anon INSERT public.projects` → **BLOCKED (`42501: permission denied for table projects`)**
  - `anon SELECT public.users` → **BLOCKED (`42501: permission denied for table users`)**
  - `anon SELECT public.notifications` → **BLOCKED (`42501: permission denied for table notifications`)**
- Live DB `CHECK` constraint probe (`github_url = 'javascript:alert(1)'`):
  - **BLOCKED (`23514: violates check constraint "chk_projects_github_url_scheme"`)**.

### Frontend Impact
- Unlocks full **Admin** capabilities immediately in `ed_cv_project`:
  - `GET /api/v1/users/me` returns `role: 'admin'`, `Eduardo Brito`.
  - `GET /api/v1/notification` returns your live notifications without error toasts.
  - `/dashboard/projects` unlocks **Add Project**, **Edit**, **Delete**, and one-click **Featured** star toggles.
  - `/dashboard/settings` unlocks the **Team Management** tab (`GET /api/v1/users/all`, invite, remove).

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Ensure both backend (`npm run start:dev` on port `3001`) and frontend (`npm run dev` on port `5173`) are running.
2. Open `http://localhost:5173/auth/login` and sign in as `edbrito.luis@gmail.com` (or refresh `http://localhost:5173/dashboard` if already logged in):
   - Confirm the welcome hero now reads **Welcome back, Eduardo Brito** and the badge reads **ROLE: ADMIN** (zero notification error toasts!).
   - Click the glowing notification bell icon in the top-right header and confirm **"Admin Workspace Ready"** appears inside the slide-over Notifications drawer; click **Mark all as read** to clear the badge.
3. Click **Projects** in the left sidebar (`http://localhost:5173/dashboard/projects`):
   - Confirm the read-only banner is GONE and **Add Project**, **Edit**, **Delete**, and the **Featured** star toggles are all enabled across your 6 live projects.
4. Click **Settings** (`http://localhost:5173/dashboard/settings`):
   - Confirm your **First Name** (`Eduardo`) and **Last Name** (`Brito`) populate cleanly and the **Team Management** tab is now visible; click **Team Management** to inspect your live workspace team directory table.


---

## 2026-12-08 — Phase 7 (Milestone 7.2): Seed 5 New NDA-Safe Portfolio Projects + Update `CV Website & Portfolio` to v2

### What Changed
- Created and pushed idempotent migration `supabase/migrations/20261208000001_seed_new_portfolio_projects.sql` to live production Supabase (`nmjrcisatahrigxedumx`) using `to_jsonb(...)` to match the live `jsonb` `technologies`, `features`, and `metrics` columns:
  1. **Finance App — Couples Financial Planning & Local-First AI Copilot** (`personal`, `completed`, priority `95`, public GitHub URL)
  2. **Multi-Tenant Fleet Routing & Maps Microservice** (`company`, `completed`, priority `92`, NDA-safe private case study)
  3. **UK Recycling Operations & AI Transport Dispatch Platform** (`company`, `completed`, priority `90`, NDA-safe private case study)
  4. **Voice AI Legal Intake & CRM Platform (UK Law Firm)** (`company`, `completed`, priority `88`, NDA-safe private case study)
  5. **Commercial Waste Fleet Optimization & B2B Prospect Radar** (`company`, `completed`, priority `86`, NDA-safe private case study)
  6. Updated existing **`CV Website & Portfolio`** (`610671d3-4da2-41a9-96bd-93ca1007a200`) to v2 (`completed`, priority `84`, `live_url: https://ed-cv-project.onrender.com`, Obsidian Studio + NestJS 11 + Pino + RLS stack).
- Preserved all 5 other original production rows untouched (`DJ Request Platform`, `Enterprise Microservices Architecture`, `OliviaAI Crypto Platform & Gaming`, `Olivia AI Platform Infrastructure`, `DJ Request App Backend API`).

### Verification Performed
- `supabase db push --remote --yes`: exited `0`, migration applied cleanly.
- Live NestJS API verification (`http://localhost:3001/api/v1/projects` & `/stats`):
  - `total: 11`, `completed: 9`, `inProgress: 2`, `planned: 0`, `archived: 0`, `featured: 11`, `company: 7`, `personal: 4`, `freelance: 0`.
  - Confirmed all 5 newly added projects + updated CV v2 appear at the top ordered by `priority DESC` with full metrics, stack arrays, and NDA-safe private links (`githubUrl: null`, `liveUrl: null` on confidential company builds).

### Frontend Impact
- Both the public `/projects` showcase and the Admin `/dashboard` & `/dashboard/projects` screens immediately reflect all **11 live projects** with zero frontend code changes required.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Open `http://localhost:5173/projects` in your browser (or refresh if already open):
   - Confirm the 4 summary stat tiles now display **Total Projects: 11**, **Completed: 9**, **In Progress: 2**, and **Featured: 11**.
   - Confirm your 5 new flagship builds appear at the top of the catalog: **Finance App**, **Multi-Tenant Fleet Routing & Maps Microservice**, **UK Recycling Operations & AI Transport Dispatch Platform**, **Voice AI Legal Intake & CRM Platform (UK Law Firm)**, and **Commercial Waste Fleet Optimization & B2B Prospect Radar**, followed by your updated **CV Website & Portfolio** (now marked **Completed** with both **Live Demo** and **Source Code** buttons!).
   - Confirm the 4 enterprise case studies show the clean lock badge (**Private enterprise case study**) instead of dead repo links, and expand **Key Highlights** on each to read the full technical breakdown.
   - Try searching for `Gemini`, `VRP`, or `Ollama` in **Search Projects** to verify instant filtering across all 11 projects.
2. Open `http://localhost:5173/dashboard` and `/dashboard/projects`:
   - Confirm **Portfolio Metrics** displays `11` total (`7 company · 4 personal · 0 freelance`) and all 11 rows appear in the admin table with live **Edit**, **Delete**, and **Featured** star toggle buttons.


---

## 2026-12-08 — Phase 7 (Milestone 7.3): Final Full-Stack Verification Gate & Render Deployment Readiness

### Verification Performed
- `npm run build` (`nest build`): **0 errors** (emits `dist/main.js` cleanly for `npm run prod` / `npm run start:prod`).
- `npm test` (`jest`): **15 test suites passed, 68 tests passed** (clean exit, zero open handles).
- `npm run test:e2e`: **2 test suites passed, 8 tests passed**.
- Live Supabase (`nmjrcisatahrigxedumx`) serves all **11 projects** cleanly with strict RLS, URL scheme `CHECK` constraints, GIN indexing, `public.users` admin RBAC, `public.notifications`, and Pino structured request/response tracing with secret redaction.

### Frontend Impact
- All frontend endpoints (`/api/v1/health*`, `/api/v1/contact`, `/api/v1/projects*`, `/api/v1/users/*`, `/api/v1/notification`) verified end-to-end against `ed_cv_project` (`52` Vitest tests + live `/browser` verification passing with zero CSP/console errors).

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Follow the final end-to-end checklist in `ed_cv_project/docs/frontend-completed-tasks.md` across `/`, `/projects` (all 11 projects), `/auth/login`, `/dashboard`, `/dashboard/projects` (Admin CRUD), and `/dashboard/settings` while watching structured Pino `REQUEST/RESPONSE` banners stream in the backend terminal with `Authorization` headers safely redacted.
2. When deploying to Render, verify the backend Render environment variables (`FRONTEND_URL=https://ed-cv-project.onrender.com`, `SUPABASE_URL`, `SUPABASE_KEY`, `EMAIL_USER`, `EMAIL_PASS`, `LOG_LEVEL=info`, `SERVICE_NAME=ed-cv-project-microservice`, `MAX_LOG_BODY_LENGTH=500`) and Start Command (`npm run prod`), then hit `https://ed-cv-project-microservice.onrender.com/api/v1/health/live` to confirm production liveness.

---

## 2026-12-08 — Production Hotfix: Resend HTTPS Contact Email Delivery + Supabase Contact Inbox & Admin Bell Notifications

### Root Cause
- Render Free Web Services block outbound SMTP ports (`25`, `465`, `587`), causing Nodemailer Gmail SMTP (`service: 'gmail'`) on `POST /api/v1/contact` and `GET /api/v1/health` to hang indefinitely without sending emails or responding.
- Additionally, local `.env` Gmail App Password credentials were rejected by Google SMTP (`EAUTH 535-5.7.8`).

### What Changed
- **Database Migration (pushed live to `nmjrcisatahrigxedumx`):**
  - Created and pushed `supabase/migrations/20261208000002_create_contact_messages.sql` adding `public.contact_messages` (`name`, `email`, `subject`, `message`, `ip_address`, `user_agent`, `email_delivered`, `delivery_provider`, `created_at`), `REVOKE ALL FROM anon`, `service_role` full access, and admin-only `SELECT`/`DELETE` RLS policies via `public.is_admin()`.
- **Backend Contact Persistence & Admin Alerts:**
  - Created `src/repositories/contact/contact.repository.ts` + `src/repositories/contact/contact.repository.spec.ts` to persist every valid contact submission in `public.contact_messages` and insert an unread `public.notifications` alert for all `admin` users (`role = 'admin'`).
  - Updated `src/module/contact/contact.module.ts` to import `SupabaseModule` and provide `ContactRepository`.
- **Resend HTTPS Email Delivery (Port 443) + Hardened SMTP Timeouts:**
  - Upgraded `src/services/contact/contact.service.ts` + `src/services/contact/contact.service.spec.ts`:
    - Primary delivery via **Resend HTTPS API** (`POST https://api.resend.com/emails`, port `443`, `AbortSignal.timeout(10000)`, default `RESEND_FROM = 'Portfolio Contact <onboarding@resend.dev>'`, `reply_to` set to visitor's email, HTML-escaped body + plain text fallback).
    - Keeps Nodemailer Gmail SMTP strictly as a fallback with `connectionTimeout: 6000`, `greetingTimeout: 6000`, and `socketTimeout: 8000` so `/api/v1/contact` and `/api/v1/health` never hang.
    - `verifyConnection()` reports `{ healthy: true, error: null }` immediately when `RESEND_API_KEY` and a recipient (`CONTACT_TO_EMAIL` or `EMAIL_USER`) are configured.
    - Guarantees zero lost visitor messages: even if email credentials are temporarily missing or failing, every submission is still stored in `public.contact_messages` and surfaced in the Admin Notifications Bell.
- **Environment Documentation:**
  - Documented `RESEND_API_KEY`, optional `RESEND_FROM`, and `CONTACT_TO_EMAIL` in `.env.example`.

### Verification Performed
- `supabase db push --remote --yes`: exited `0`, `20261208000002_create_contact_messages.sql` applied cleanly to live Supabase `nmjrcisatahrigxedumx`.
- Live `anon` RLS verification on `public.contact_messages`:
  - `anon SELECT` → **BLOCKED (`42501: permission denied for table contact_messages`)**
  - `anon INSERT` → **BLOCKED (`42501: permission denied for table contact_messages`)**
- `npm run build` (`nest build`): **0 errors**.
- `npm test` (`jest`): **16 test suites passed, 73 tests passed**.
- `npm run test:e2e`: **2 test suites passed, 8 tests passed**.

### Frontend Impact
- Zero frontend code changes required — `POST /api/v1/contact` returns the exact `{ success: true, message, timestamp }` contract expected by `ed_cv_project/services/contact.service.ts`, now completing in under a second instead of hanging on Render.
- Logged-in Admin users now also automatically receive a live unread notification in the `/dashboard` Notifications Bell whenever a visitor submits the Contact Form.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Configure `RESEND_API_KEY` (from your free Resend account registered with `edbrito.luis@gmail.com`) and `CONTACT_TO_EMAIL=edbrito.luis@gmail.com` in **Render Dashboard → `ed-cv-project-microservice` → Environment**, then push your backend commit and wait for Render to finish deploying.
2. Open `https://ed-cv-project-microservice.onrender.com/api/v1/health` in a browser tab — confirm it responds immediately (no 25s hang) with `"status": "healthy"` and `"email": { "healthy": true }`.
3. Open `https://ed-cv-project.onrender.com/` in your browser and scroll down to the **Let's Connect** Contact Form.
4. Fill in your **Name**, a test **Email** (e.g. `eduardo7.brito@gmail.com`), **Subject** (`Testing Resend`), and **Message** (`Hello from production portfolio contact form!`), then click **Send Message**:
   - Confirm a green success toast appears within ~1 second and the form resets cleanly.
5. Check your **`edbrito.luis@gmail.com`** inbox (and Spam/Promotions once just in case):
   - Confirm the formatted email from **Portfolio Contact** arrived and clicking **Reply** in Gmail automatically addresses `eduardo7.brito@gmail.com`.
6. Sign in at `https://ed-cv-project.onrender.com/auth/login` and open `/dashboard`:
   - Click the glowing **Notifications Bell** in the top-right header and confirm a new unread notification appears showing the sender's name and subject.

---

## 2026-12-09 — Enhancement Task 5: Admin Contact Inbox API (`GET /api/v1/contact/messages` & `DELETE /api/v1/contact/messages/:id`)

### What Changed
- **DTOs (`src/models/contact.dto.ts`):** Added `CONTACT_DELIVERY_PROVIDERS`, `ContactDeliveryProvider`, `ContactMessageDto`, and `DeleteContactMessageResponseDto`.
- **Mapper (`src/mappers/contact/contact.mapper.ts` + `contact.mapper.spec.ts`):** Created pure `ContactMapper` (`toDomain`, `entityToListDto`) mapping `snake_case` `public.contact_messages` rows to camelCase `ContactMessageDto` without leaking raw `ip_address` / `user_agent` metadata and normalizing delivery providers safely.
- **Repository (`src/repositories/contact/contact.repository.ts` + `contact.repository.spec.ts`):** Added `findAll()` (ordered `created_at DESC`) and `deleteById(id)` (returning `404` `ContactException` when not found, `500` on database failures).
- **Service (`src/services/contact/contact.service.ts` + `contact.service.spec.ts`):** Added `getMessages()` and `deleteMessage(id)` delegating cleanly to `ContactRepository`.
- **Controller (`src/controllers/contact/contact.controller.ts` + `contact.controller.spec.ts`):** Added `@Roles('admin') @Get('messages')` and `@Roles('admin') @Delete('messages/:id')` (`ParseUUIDPipe`) while preserving `@Public() @Post()` for visitor contact form submissions.
- **E2E Security Test (`test/app.e2e-spec.ts`):** Verified both `GET /api/v1/contact/messages` and `DELETE /api/v1/contact/messages/:id` reject unauthenticated requests with `401 Unauthorized`.

### Verification Performed
- `npm run build` (`nest build`): **0 errors**.
- `npm test` (`jest`): **17 test suites passed, 80 tests passed**.
- `npm run test:e2e`: **2 test suites passed, 9 tests passed**.

### Frontend Impact
- Powers the new `/dashboard/messages` Admin Contact Inbox in `ed_cv_project` (`services/contact.service.ts` via `authFetch`), allowing workspace admins to search, inspect, reply to (`mailto:`), and permanently delete stored portfolio inquiries.

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Restart (or let watch-mode reload) `ed-cv-project-microservice` (and push to Render when ready to deploy), then open `http://localhost:5173/` (or `https://ed-cv-project.onrender.com/`).
2. Submit a quick test inquiry in the **Get In Touch** form on `/` (confirm the green success toast appears).
3. Sign in as your Admin account (`edbrito.luis@gmail.com`) at `/auth/login` and click **Messages** in the left dashboard sidebar (`/dashboard/messages`):
   - Confirm your test message appears at the top of the inbox list with sender name, email, date, and delivery badge (`Emailed` / `Saved`).
   - Click a message to read the full body on the right, test the **Search** input to filter messages, click **Reply via Email** to confirm your mail client opens pre-addressed with `Re: <Subject>`, and click **Delete** → **Delete Message** in the confirmation dialog to verify deletion removes the row cleanly and shows `"Message deleted."`.
4. Confirm that visiting `/dashboard/messages` while logged out redirects immediately to `/auth/login` (and that non-admin users see the **"Admin access required"** guard instead of any messages).

---

## 2026-12-09 — Feature: Cadence Android APK Streaming Download Endpoint & Project Rename Migration

### What Changed
- **Database Migration (pushed live to `nmjrcisatahrigxedumx`):**
  - Created and pushed `supabase/migrations/20261209000000_update_cadence_project_and_apk.sql`, renaming the personal Finance App row to **`Cadence — Couples Financial Planning & Local-First AI Copilot`** and setting `live_url = 'https://ed-cv-project-microservice.onrender.com/api/v1/downloads/cadence.apk'`.
- **NestJS Streaming `download` Vertical Slice ("one file, one folder"):**
  - Created `src/exceptions/download/download.exception.ts`.
  - Created `src/services/download/download.service.ts` + `download.service.spec.ts` using a strict allowlist (`cadence.apk`), constant-memory `fs.createReadStream` from `<cwd>/public/cadence.apk`, exact byte length via `fs.statSync`, and `404` `DownloadException` protection against path traversal or missing files.
  - Created `src/controllers/download/download.controller.ts` + `download.controller.spec.ts` exposing `@Public() @Get('cadence.apk')` (rate-limited to 20 req/min, `Cache-Control: public, max-age=3600`) returning NestJS `StreamableFile` with `Content-Type: application/vnd.android.package-archive` and `Content-Disposition: attachment; filename="cadence.apk"`.
  - Created `src/module/download/download.module.ts` and registered it in `src/app.module.ts`.
- **Logger Hardening & E2E Test:**
  - Added a `Buffer.isBuffer(data)` safety guard to `src/middleware/request-logger.middleware.ts` so binary payloads can never bloat log output.
  - Extended `test/app.e2e-spec.ts` to verify `HEAD /api/v1/downloads/cadence.apk` returns `200 OK` with Android APK MIME type, attachment disposition, and byte length.

### Verification Performed
- `supabase db push --remote --yes`: exited `0`, migration applied cleanly to live Supabase.
- `npm run build` (`nest build`): **0 errors**.
- `npm test` (`jest`): **19 test suites passed, 83 tests passed**.
- `npm run test:e2e`: **2 test suites passed, 10 tests passed**.
- Live `HEAD http://localhost:3001/api/v1/downloads/cadence.apk`: **`200 OK`**, `Content-Type: application/vnd.android.package-archive`, `Content-Disposition: attachment; filename="cadence.apk"`, `Content-Length: 81953003` (78 MB).

### Frontend Impact
- Powers the new **Download App (APK)** CTA across Home (`/`), `/projects`, the Cadence Case Study drawer, and `/cv` in `ed_cv_project` (automatically resolving against local `:3001` in dev and Render in production).

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Ensure both `ed-cv-project-microservice` (with `public/cadence.apk`) and `ed_cv_project` are running locally (or pushed to Render).
2. Open `http://localhost:5173/` (or `https://ed-cv-project.onrender.com/`) and scroll to **Selected Flagship Systems**:
   - Confirm the first card now reads **`Cadence — Couples Financial Planning & Local-First AI Copilot`**.
   - Click **`Download App (APK)`** and confirm your browser immediately begins downloading **`cadence.apk`** (~78 MB) with zero errors.
3. Open `/projects`, click **Case Study** on **Cadence**, and also open `/cv`:
   - Confirm **`Download App (APK)`** (and **`Download Android App (APK)`** on `/cv`) appears cleanly on all three views alongside the GitHub Source Code link.
4. *(On an Android phone)* Tap **Download App (APK)** from your live Render portfolio URL and confirm Android recognizes the `cadence.apk` package cleanly for installation.

---

## 2026-12-09 — Fix: Migrate Cadence APK (131 MB) to Permanent GitHub Releases CDN & Clean Git Tracking

### Root Cause
- The updated `public/cadence.apk` grew to **131 MB**, exceeding GitHub's hard 100 MB per-file push limit and blocking commits in GitHub Desktop.

### What Changed
- **Git & Disk Cleanup:**
  - Deleted `public/cadence.apk` from the repo (`git rm -f public/cadence.apk`) and added `public/*.apk` and `*.apk` to `.gitignore` so future mobile builds never bloat git or block pushes.
- **Database Migration (pushed live to `nmjrcisatahrigxedumx`):**
  - Created and pushed `supabase/migrations/20261209000001_point_cadence_to_github_releases.sql` pointing Cadence's `live_url` to the permanent GitHub Releases latest CDN URL: `https://github.com/Eduardo-byte/ed-cv-project-microservice/releases/latest/download/cadence.apk`.
- **Backend Redirect Upgrade:**
  - Updated `src/services/download/download.service.ts` + `download.service.spec.ts` and `src/controllers/download/download.controller.ts` + `download.controller.spec.ts` so `@Public() GET /api/v1/downloads/cadence.apk` issues a clean `302 Found` redirect to `CADENCE_APK_DOWNLOAD_URL` (validated as `http(s)://`, defaulting to the permanent GitHub Releases URL).
  - Documented optional `CADENCE_APK_DOWNLOAD_URL` in `.env.example` and updated `test/app.e2e-spec.ts` to assert the `302` redirect.

### Verification Performed
- Verified live GitHub Releases URL returns `HTTP/2 200`, `content-type: application/vnd.android.package-archive`, `content-disposition: attachment; filename=cadence.apk`, `content-length: 136921107` (131 MB).
- `supabase db push --remote --yes`: exited `0`, migration applied cleanly to live Supabase.
- `npm run build` (`nest build`): **0 errors**.
- `npm test` (`jest`): **19 test suites passed, 85 tests passed**.
- `npm run test:e2e`: **2 test suites passed, 10 tests passed**.
- Live `HEAD http://localhost:3001/api/v1/downloads/cadence.apk`: **`302 Found`** → `https://github.com/Eduardo-byte/ed-cv-project-microservice/releases/latest/download/cadence.apk`.

### Frontend Impact
- All **Download App (APK)** buttons across Home (`/`), `/projects`, the Case Study drawer, and `/cv` now download the 131 MB `cadence.apk` directly from GitHub's global CDN (faster downloads, zero Render bandwidth/RAM load, and automatic updates whenever a new GitHub Release is published).

### How to Test on the Frontend as a Software User (Human QA Walkthrough)
1. Open GitHub Desktop on `ed-cv-project-microservice` and confirm the "Files Too Large" warning is completely gone (`public/cadence.apk` shows cleanly as deleted, and pushing succeeds cleanly).
2. Open `http://localhost:5173/` (or `https://ed-cv-project.onrender.com/`) and scroll to **Cadence — Couples Financial Planning & Local-First AI Copilot** (also check `/projects`, the Case Study drawer, and `/cv`):
   - Hover over **`Download App (APK)`** and confirm it points straight to `https://github.com/Eduardo-byte/ed-cv-project-microservice/releases/latest/download/cadence.apk`.
   - Click **`Download App (APK)`** and confirm your browser immediately downloads the full **131 MB `cadence.apk`** from GitHub's CDN with zero errors.
3. Also test visiting `http://localhost:3001/api/v1/downloads/cadence.apk` (or your live Render `/api/v1/downloads/cadence.apk`) directly in a browser tab — confirm it redirects seamlessly (`302`) and starts downloading `cadence.apk`.




