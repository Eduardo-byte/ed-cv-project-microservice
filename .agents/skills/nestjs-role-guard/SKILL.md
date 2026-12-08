---
name: nestjs-role-guard
description: Use when adding or reviewing authentication/authorization on a NestJS endpoint in this backend — applying AuthGuard/@Roles correctly, and testing that unauthorized/unauthenticated requests are actually rejected.
---

# Protect an endpoint with auth and roles

Read `AGENTS.md` at the repo root first — security is mandatory, not
optional, for every endpoint in this backend.

## Steps

1. Confirm the route sits behind `AuthGuard` (`src/auth/auth.guard.ts`) —
   either applied globally, at module level, or explicitly on the
   controller/method. Never add a new endpoint without it unless the route
   is deliberately, explicitly public (e.g. a health check) — that must be
   a stated design decision, not an oversight.
2. If the endpoint should not be usable by every authenticated user, add
   `@Roles('admin')` (or the relevant role string) right next to the HTTP
   method decorator — see `user.controller.ts`'s `invite` endpoint for the
   reference pattern. This relies on `AuthRolesGuard`
   (`src/auth/auth.roles.guard.ts`) reading metadata set by
   `src/auth/auth.roles.decorator.ts`.
3. Never remove or weaken an existing guard to make an endpoint easier to
   call, easier to test, or to "just get it working" — if a test can't
   satisfy the guard, override it properly in the test (see step 5), don't
   touch production auth code.
4. Read the authenticated caller from `request.user`, typed as
   `SupabaseJwtPayload` (see `src/auth/auth.guard.ts`) — never from a
   manually re-parsed token or a custom header.
5. Testing (mandatory, see `resources/guard-test-patterns.md` for full
   examples):
   - Unit test: override the guard with
     `.overrideGuard(AuthGuard).useValue({ canActivate: () => true })` so
     you can test the handler logic in isolation (see
     `user.controller.spec.ts`).
   - If this is a new or changed role check, add an integration/e2e test
     under `test/` asserting a request without the token is rejected
     (401) and a request with the wrong role is rejected (403) — proving
     the real guard chain, not just the handler logic.

## Reference

See `resources/guard-test-patterns.md` for concrete unit + e2e test
snippets for both the "missing token" and "wrong role" cases.
