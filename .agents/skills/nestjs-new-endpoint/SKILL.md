---
name: nestjs-new-endpoint
description: Use when adding a new endpoint/method to an existing controller/service/repository in this NestJS backend (not a brand-new domain) — keeps layering, guards, and tests consistent with what already exists.
---

# Add a new endpoint to an existing controller

Read `AGENTS.md` at the repo root first. This skill is for extending an
existing domain (e.g. adding `DELETE /users/:id` to `UserController`), not
for creating a new one — see the `nestjs-crud-domain` skill for that.

## Steps

1. Add the method to the existing controller, delegating immediately to a
   (possibly new) service method — no inline business logic in the
   controller.
2. Guard it: keep it behind the controller/module's existing `AuthGuard`,
   and add `@Roles(...)` (see the `nestjs-role-guard` skill) if the
   endpoint should not be open to every authenticated user — e.g. anything
   that mutates data or exposes admin-only information.
3. If the endpoint needs a new query/mutation, add the method to the
   matching repository, not the service. Always destructure
   `{ data, error }` from Supabase calls and translate errors into the
   domain's existing `<Domain>Exception`.
4. If a new error case is introduced, throw the existing `<Domain>Exception`
   with a new message — don't create a new exception class unless the
   domain doesn't have one yet. Log the failure via
   `Logger(ClassName.name)`, without leaking sensitive payloads.
5. If the request body needs new/changed fields, extend the existing DTO
   with additive fields (`@IsOptional()` for anything not already
   required), to avoid breaking existing consumers of that DTO.
6. Add unit tests for the new controller method, the new/changed service
   method, and the new/changed repository method (see the
   `nestjs-unit-testing` skill for the exact per-layer pattern). Do not
   rewrite existing test cases unless they are now incorrect because of
   this change.
7. If this is a new guarded route or a security-relevant change (new role
   check, new public route), extend the e2e suite under `test/` to cover
   it — unit tests with mocked guards aren't enough to prove the guard
   chain is actually wired correctly end-to-end.

## What NOT to do

- Don't put Supabase queries in the controller or service.
- Don't format error responses manually — throw the domain exception and
  let `AllExceptionsFilter` handle the HTTP response shape.
- Don't touch unrelated endpoints/business logic in the same file while
  making this change.
