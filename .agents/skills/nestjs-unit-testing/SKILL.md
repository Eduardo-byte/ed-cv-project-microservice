---
name: nestjs-unit-testing
description: Use whenever adding or changing a controller, service, repository, mapper, or DTO in this NestJS backend — testing is mandatory, not optional, and this skill gives the exact per-layer pattern plus when to add integration/e2e tests.
---

# Write unit and integration tests

Read `AGENTS.md` at the repo root first: every controller, service,
repository, mapper, and non-trivial DTO added or changed in this backend
must ship with a matching `.spec.ts` in the same change — not a follow-up
task. A change is not done until `npm test` passes with the new/updated
tests.

## Per-layer pattern

- **Controller** — see `resources/controller.spec.example.ts` (mirrors the
  real `user.controller.spec.ts`). Use `Test.createTestingModule` with the
  real controller and a fully mocked service
  (`{ provide: XService, useValue: { method: jest.fn() } }`), and
  `overrideGuard(AuthGuard).useValue({ canActivate: () => true })`. Assert
  the controller calls the service with the right args, returns its result
  unchanged, propagates thrown errors, and handles empty results —
  controllers have no logic of their own beyond wiring, so test the wiring,
  not the service's behavior again.
- **Service** — see `resources/service.spec.example.ts`. Mock the
  repository (and any other injected services). Assert orchestration logic
  (error translation, calling multiple repositories, shaping the response)
  for both success and failure paths.
- **Repository** — see `resources/repository.spec.example.ts` and the
  `nestjs-supabase-integration` skill. Mock `'SUPABASE_CLIENT'` and the
  mapper. Assert the correct table/query is used, Supabase errors become
  the domain exception (never swallowed or re-thrown raw), and returned
  data passes through the mapper.
- **Mapper** — see `resources/mapper.spec.example.ts`. Pure input/output
  assertions, no mocking needed. Cover a fully-populated record, missing
  optional fields, and empty arrays.
- **DTO** — see `resources/dto.spec.example.ts`. Use `class-validator`'s
  `validate()` to assert invalid payloads produce validation errors and
  valid payloads don't.

## When to add integration/e2e tests

Add or extend a `test/*.e2e-spec.ts` (see `test/jest-e2e.json`) when a
change can't be safely verified by mocks alone — most commonly:

- a brand-new guarded route (see the `nestjs-role-guard` skill for the
  auth-specific e2e patterns — missing token / wrong role),
- a new module wiring multiple real providers together,
- any security-relevant check (role enforcement, token validation).

Skip e2e tests for purely additive/internal changes that are already fully
covered by unit tests — don't add e2e tests as a reflex, add them when
mocks would hide a real integration risk.

## Running tests

```bash
npm test           # unit tests
npm run test:cov   # unit tests with coverage
npm run test:e2e   # e2e tests
```
