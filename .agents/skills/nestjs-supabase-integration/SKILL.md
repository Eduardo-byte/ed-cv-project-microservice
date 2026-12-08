---
name: nestjs-supabase-integration
description: Use when a repository in this NestJS backend needs to query a Supabase table (new or existing) — correct error handling, mapping, and logging conventions so failures surface as domain exceptions instead of raw Supabase errors.
---

# Add or extend a Supabase table integration

Read `AGENTS.md` at the repo root first. Repositories are the *only* layer
allowed to talk to `this.supabase` — this skill governs how that
conversation should look.

## Steps

1. If the table or column doesn't exist yet, create it first via a
   versioned migration in `../supabase/migrations` — follow the
   `supabase-migration` skill (naming, RLS, `service_role` grant,
   policies). This skill covers only the backend repository code.
2. In the repository, define the table name as a class-level constant
   (`private readonly TABLE_X = 'x';`) rather than inlining the string in
   every query — see `src/repositories/user/user.repository.ts`.
3. Always destructure `{ data, error }` from the Supabase call. Check
   `error` first:
   - Log with `this.logger.error(...)` — include the operation and
     identifiers (table, id), never the full row payload if it may carry
     PII/credentials.
   - Throw the domain's `<Domain>Exception` with
     `HttpStatus.INTERNAL_SERVER_ERROR` (or a more specific status if the
     error is a genuine client error, e.g. a constraint violation you can
     confidently attribute to bad input).
4. Never return raw Supabase rows from the repository — always pass `data`
   through the domain's mapper (`toDomain` / `entityToListDto`) before
   returning.
5. Handle the not-found case explicitly (`data` null/empty) — prefer
   `.maybeSingle()` over `.single()` for by-id lookups so a missing row is
   a clean `null` rather than a Supabase error, and return `null` or `[]`
   as appropriate. Don't let an empty result be conflated with an error.
6. Avoid repeated log-and-throw blocks: centralize error translation in one
   private helper (e.g. `toException(operation, error)`) that logs and
   returns the domain exception — see the repository template in the
   `nestjs-crud-domain` skill.
7. Write repository unit tests mocking `'SUPABASE_CLIENT'` covering: the
   success path, the Supabase-error path (assert the domain exception is
   thrown with the right message/status), and the not-found/empty path. See
   `resources/repository-test-pattern.md` and the `nestjs-unit-testing`
   skill.
8. If this table backs a new guarded route, add/extend an e2e test — see
   the `nestjs-role-guard` skill for the guard-testing half of that.

## What NOT to do

- Don't let a Supabase error escape a repository method unhandled or as a
  raw `Error`/generic `HttpException` — always translate to the domain
  exception.
- Don't add a new database client, ORM, or query builder — this project
  standardizes on the Supabase JS client via the `'SUPABASE_CLIENT'` token.
- Don't log full row payloads that may contain PII or secrets — log
  identifiers and error messages instead.
