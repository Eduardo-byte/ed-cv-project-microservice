---
name: nestjs-crud-domain
description: Use when adding a brand-new domain/resource (e.g. "product", "invoice") to the NestJS backend — scaffolds controller, service, repository, mapper, DTO, exception and module following this project's existing layering, with tests and guards included from the start.
---

# Add a new CRUD domain

Goal: expose a new domain (e.g. `GET /products/all`) following the exact
same vertical-slice pattern already used by `user` and `notification`.
Read `AGENTS.md` at the repo root first — this skill only elaborates the
"add a new domain" workflow.

## Non-negotiables (see `AGENTS.md` for the full rationale)

- Every file created here gets a matching `.spec.ts` in the same step — not
  a follow-up. A domain isn't done until `npm test` passes with new tests.
- The controller is behind `AuthGuard` by default; add `@Roles(...)` if it
  shouldn't be open to every authenticated user.
- Log actions/errors via `Logger(ClassName.name)`; never log secrets or full
  PII payloads.
- Don't touch other domains' files while building this one.
- Every file goes in its own `<domain>/` subfolder under its layer folder
  (`controllers/<domain>/`, `services/<domain>/`, `repositories/<domain>/`,
  `mappers/<domain>/`, `exceptions/<domain>/`, `module/<domain>/`) — never
  loose directly inside the layer folder. See "One file, one folder" in
  `AGENTS.md`.

## Steps

1. **Table first** — if the domain needs a new Supabase table, create it
   via a versioned migration in `../supabase/migrations` following the
   `supabase-migration` skill (RLS enabled, `service_role` grant,
   least-privilege policies). Never assume the schema exists.
2. **DTO** — `src/models/<domain>.dto.ts`. Copy
   `resources/dto.example.ts`, rename, adjust fields with `class-validator`
   decorators (optional fields → `@IsOptional()`, enums → `@IsIn([...])`
   mirroring the Postgres enum from the migration).
3. **Mapper** — `src/mappers/<domain>/<domain>.mapper.ts`. Copy
   `resources/mapper.example.ts`: it exports a `<Domain>Entity` interface
   describing the snake_case table row (so no `any` leaks out of the
   repository) plus `toDomain(row)` / `entityToListDto(rows)` converting to
   the camelCase DTO.
4. **Exception** — `src/exceptions/<domain>/<domain>.exception.ts`. Copy
   `resources/exception.example.ts`, extends `HttpException`.
5. **Repository** — `src/repositories/<domain>/<domain>.repository.ts`. Copy
   `resources/repository.example.ts`: inject the typed `SupabaseClient` via
   the `'SUPABASE_CLIENT'` token plus the mapper, define a `TABLE_<DOMAIN>`
   constant, always check `{ data, error }`, and route every error through
   one private `toException()` helper (log, then throw the domain
   exception) instead of repeating log-and-throw blocks per method. Map
   rows before returning; use `.maybeSingle()` for by-id lookups so
   not-found is `null`, not an error.
6. **Service** — `src/services/<domain>/<domain>.service.ts`. Copy
   `resources/service.example.ts`: delegates to the repository, holds any
   orchestration/business logic. One responsibility per method — extract
   private helpers rather than growing a method past a screen.
7. **Controller** — `src/controllers/<domain>/<domain>.controller.ts`. Copy
   `resources/controller.example.ts`: `@Controller("/<domains>")`, RESTful
   routes (nouns + HTTP verbs), thin methods with explicit return types,
   `@Roles()` where needed. Request bodies must be DTO classes so the
   global `ValidationPipe` validates them.
8. **Module** — `src/module/<domain>/<domain>.module.ts`. Copy
   `resources/module.example.ts`, then register it in
   `src/app.module.ts`'s `imports`.
9. **Tests** — for every file above, add the matching `.spec.ts`. Use
   `resources/controller.spec.example.ts` as the controller test template
   (mock the service, `overrideGuard(AuthGuard)`), and follow the
   `nestjs-unit-testing` skill for service/repository/mapper/DTO test
   patterns.
10. If this domain introduces a new end-to-end flow (new table, new guarded
    route), add/extend an e2e test under `test/` — see the
    `nestjs-unit-testing` skill.
