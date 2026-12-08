# AGENTS.md — Backend (NestJS)

This file guides AI agents (and humans) generating or modifying code in this
backend. Its purpose is to keep new code consistent with what already exists,
not to introduce new architectural patterns.

## Working in the full workspace

When the workspace (or the folder you were opened in) contains both the
backend and the frontend, you must **read both `AGENTS.md` files — this one
and the frontend's — at the start of every new task**, before writing any
code. A task that touches one side usually has a contract on the other side
(DTOs ↔ service types, guards ↔ `authFetch`, migrations ↔ mappers), and you
can't respect a contract you haven't read.

### Features are full-stack by default

When the user asks for a feature (e.g. "create a chat", "add comments",
"let users favorite items"), that request implies **every layer the feature
needs — not just the one it was phrased in**. "Create a chat in React"
still means: a `chats`/`messages` table, a backend domain to serve it, a
frontend service to call it, and the UI. Before writing any code:

1. **Map the feature across all layers.** List what it needs in the
   database (tables, columns, RLS), in this backend (domain slice:
   controller, service, repository, mapper, DTO, exception, module +
   tests), and in the frontend (service module, types, pages/components +
   tests).
2. **Check what already exists.** Look for the table in
   `../supabase/migrations`, the domain under `src/`, and the service under
   the frontend's `services/` — only build the parts that are missing.
3. **Build in dependency order:** migration first
   (`supabase-migration` skill) → backend domain (`nestjs-crud-domain` /
   `nestjs-new-endpoint` skills) → frontend service (frontend
   `react-service` skill) → UI (frontend `react-component` skill).
4. **Scope down only when told to.** Deliver a single layer only when the
   user explicitly limits the scope ("just the UI", "the endpoint already
   exists") or when step 2 shows the other layers already exist. Never
   silently deliver UI-only (or backend-only) for a feature that has no
   backend (or no consumer) — if the scope is genuinely ambiguous, ask.

A feature is not done until every layer it needs exists, is wired
together, and its tests pass on both sides.

## Golden rule

**Do not change existing behavior, structure, or public contracts unless
explicitly asked to.** When adding a feature, follow the same layering and
naming conventions already used by the `user` and `notification` modules.
When in doubt, copy the closest existing example and adapt it — don't
invent a new pattern.

## Stack

- NestJS 11, TypeScript
- Supabase (`@supabase/supabase-js`) as the persistence layer, accessed via
  the `SUPABASE_CLIENT` injection token (see `src/module/supabase/supabase.module.ts`)
- `class-validator` / `class-transformer` for DTO validation
- Auth via Supabase JWT verified through `AuthGuard` (`src/auth/auth.guard.ts`)
  and role checks via the `@Roles()` decorator + `AuthRolesGuard`
- Jest for unit tests
- Database schema is owned by Supabase migrations in `../supabase/migrations`
  (see "Database migrations" below)

## Application bootstrap (already configured — do not duplicate)

`src/main.ts` and `src/app.module.ts` already wire the cross-cutting
concerns globally. New code must rely on them instead of re-adding them
locally:

- **Validation**: a global `ValidationPipe({ whitelist: true,
  forbidNonWhitelisted: true, transform: true })` strips unknown body
  fields, rejects extra properties, and transforms payloads into DTO class
  instances. Consequence: every `@Body()` parameter **must** be typed with a
  `class-validator` DTO class, or the payload arrives unvalidated. Never add
  a per-route `ValidationPipe` or validate manually in handlers.
- **Error shape**: `AllExceptionsFilter` is registered globally — throw
  `HttpException` subclasses and let it format the response.
- **Security headers / CORS**: `helmet` and CORS (locked to `FRONTEND_URL`)
  are configured in `main.ts` — don't set headers per-route.
- **Rate limiting**: `ThrottlerGuard` is a global `APP_GUARD` (100 req/min
  default). Use `@Throttle({ ... })` on a route only when it needs a
  stricter limit than the default.
- **Config**: `ConfigModule.forRoot({ isGlobal: true })` is loaded — read
  configuration through `ConfigService` in new providers rather than
  scattering `process.env` lookups; validate required variables at startup
  (fail fast), never mid-request.

## Layering (one feature = one vertical slice)

Every domain (e.g. `user`, `notification`) follows this exact folder/file
layout. When adding a new domain, mirror it — don't merge layers together:

```
src/
  controllers/<domain>/<domain>.controller.ts     # HTTP layer only
  services/<domain>/<domain>.service.ts           # business logic / orchestration
  repositories/<domain>/<domain>.repository.ts    # Supabase queries only
  mappers/<domain>/<domain>.mapper.ts             # snake_case (DB) <-> camelCase (DTO)
  models/<domain>.dto.ts                          # class-validator DTOs
  exceptions/<domain>/<domain>.exception.ts       # domain-specific HttpException
  module/<domain>/<domain>.module.ts              # wires the above together
```

### One file, one folder

Every `.ts` file created anywhere under `src/` (`controllers/`, `services/`,
`repositories/`, `mappers/`, `module/`, `exceptions/`, and any future
top-level folder) gets its own subfolder named after the file, minus the
trailing layer suffix and extension — e.g. `user.controller.ts` goes in
`controllers/user/`, `notification.service.ts` in `services/notification/`,
`supabase.admin.service.ts` in `services/supabase-admin/` (dots in the
remaining name become hyphens). Its `.spec.ts` (or other companion file)
lives right next to it in that same subfolder. This keeps each folder
scanning as a flat list of domains/files instead of a growing pile of
loose `.ts` files as the project adds more of them. `models/` is the one
exception today (DTOs stay flat, one file per domain) — don't fold it in
unless asked.

When adding a new domain, mirror this exact layout — don't merge layers
together and don't put a new file directly inside `controllers/`,
`services/`, `repositories/`, `mappers/`, `module/`, or `exceptions/`
without giving it its own subfolder first.

Responsibilities must not leak across layers:

- **Controllers** never talk to Supabase directly and never contain business
  logic. They only validate input (via DTOs), call the service, and return
  the result.
- **Services** never build Supabase queries directly. They call the
  repository and hold orchestration/business logic (e.g. calling other
  services, formatting a response envelope).
- **Repositories** are the *only* place that talks to `this.supabase`. They
  translate DB errors into a domain `Exception` and always run rows through
  the domain `Mapper` before returning them.
- **Mappers** are pure functions: `entityToListDto` / `toDomain`. They convert
  `snake_case` DB columns to the camelCase DTO fields. No side effects, no
  logging.
- **DTOs** are the request/response shape. Validation rules live here via
  `class-validator` decorators, not in the controller or service.

### Example: Controller

```ts
// src/controllers/user/user.controller.ts
@Controller("/users")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get("/all")
  async getAllUsers(): Promise<UserDto[]> {
    return this.userService.getAll();
  }

  @Post('invite')
  @Roles('admin')
  async invite(@Body() dto: UserDto) {
    return this.userService.inviteUser(dto.email, dto.role!);
  }
}
```

### Example: Service

```ts
// src/services/user/user.service.ts
@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private readonly userRepository: UserRepository) {}

  async getAll(): Promise<UserDto[]> {
    return this.userRepository.getAll();
  }
}
```

### Example: Repository

```ts
// src/repositories/user/user.repository.ts
@Injectable()
export class UserRepository {
  private readonly logger = new Logger(UserRepository.name);
  private readonly TABLE_USER = 'users';

  constructor(
    @Inject('SUPABASE_CLIENT') private readonly supabase: any,
    @Inject() private readonly mapper: UserMapper,
  ) {}

  async getAll(): Promise<UserDto[]> {
    const { data, error } = await this.supabase.from(this.TABLE_USER).select('*');

    if (error) {
      const errorMessage = `Failed to get all users from table: ${this.TABLE_USER}.\n Error: ${error.message}`;
      this.logger.error(errorMessage);
      throw new UserException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack);
    }

    return this.mapper.entityToListDto(data);
  }
}
```

### Example: DTO

```ts
// src/models/user.dto.ts
export class UserDto {
  @IsOptional()
  @IsString()
  id!: string;

  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email: string = '';

  @IsOptional()
  @IsIn(['admin', 'viewer', 'user'], {
    message: 'Role must be one of: admin, viewer, user.',
  })
  role!: 'admin' | 'viewer' | 'user';
}
```

### Example: Mapper

```ts
// src/mappers/user/user.mapper.ts
@Injectable()
export class UserMapper {
  entityToListDto(data: any[]): UserDto[] {
    return data.map((user: any) => this.toDomain(user));
  }

  toDomain(data: any): UserDto {
    return {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      role: data.role,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}
```

### Example: Exception

```ts
// src/exceptions/user/user.exception.ts
export class UserException extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.BAD_REQUEST, error: any) {
    super({ message, status, error }, status, error);
  }
}
```

Every domain exception extends `HttpException` and is thrown from the
repository (or service) with a clear, logged message. Do **not** throw raw
`Error` objects or generic `HttpException`s from inside a domain — create a
`<Domain>Exception` following this pattern instead. The global
`AllExceptionsFilter`
(`src/exceptions/exception-filters/exception.filters.ts`) is the only
place that formats the final HTTP error response — don't format error
responses manually in controllers/services.

### Example: Module

```ts
// src/module/user/user.module.ts
@Module({
  imports: [SupabaseModule],
  controllers: [UserController],
  providers: [UserService, UserRepository, UserMapper],
  exports: [UserRepository, UserService],
})
export class UserModule {}
```

Register every new `<Domain>Module` in `src/app.module.ts`'s `imports`.

## Auth conventions

- Protect a route with `@Roles('admin')` (or any role string) plus the
  guards already registered globally/at module level — don't re-implement
  JWT verification per-controller. See `src/auth/auth.guard.ts` and
  `src/auth/auth.roles.decorator.ts`.
- Read the authenticated user from `request.user` (typed as
  `SupabaseJwtPayload`), not from a custom header or token re-parse.

## Database migrations

The backend never creates or alters tables at runtime. Schema changes live
in versioned SQL migrations under `../supabase/migrations` (i.e.
`AA/supabase/migrations`), applied by the Supabase CLI:

- One migration file per change, named `YYYYMMDDHHMMSS_short_description.sql`
  (e.g. `20260615000000_create_users_table.sql`).
- Every new table must: live in the `public` schema, `enable row level
  security`, `grant all ... to service_role` (the NestJS backend connects as
  `service_role`), and declare explicit RLS policies for `authenticated`
  users — least privilege, never a blanket `using (true)` policy.
- Use Postgres `enum` types for closed value sets (mirroring the DTO's
  `@IsIn([...])`), `uuid` primary keys, `timestamptz` timestamps defaulting
  to UTC `now()`, and `references ... on delete cascade` for ownership
  relations — see the existing migrations for the house style.
- Never edit an already-applied migration; fix schema mistakes with a new
  migration.
- Column names are `snake_case` in the database and converted to camelCase
  by the domain mapper — keep the two in sync when adding columns.

Follow the `supabase-migration` skill
(`.agents/skills/supabase-migration/SKILL.md`) when a repository needs a new
table or column.

## Code quality standards

Baseline expectations for all new code — the goal is code with no smells,
not just code that works:

- **Single responsibility per class and per method.** A method that fetches,
  transforms, and notifies should be three methods. If a service method
  doesn't fit on one screen, extract private helpers.
- **Depend on abstractions via constructor injection.** All collaborators
  arrive through the constructor as `private readonly`; never instantiate a
  service/repository with `new` inside business code, and never reach into
  another domain's repository — go through its exported service.
- **Type everything.** Explicit return types on every public method, no
  `any` in new code — type Supabase rows with an entity interface consumed
  by the mapper, and type the injected client as `SupabaseClient`. Prefer
  union literal types / enums over free-form strings.
- **No abbreviations in names.** Variables, methods, parameters, and loop
  variables use full words: `for (const map of maps)`, never
  `for (const m of maps)`; `notification`, never `notif`. The only accepted
  abbreviations are the universally understood ones (`idx`, `err`, `id`,
  `dto`, `url`).
- **No magic values.** Table names, roles, limits, and enum values are
  named constants or typed literals declared once — never string literals
  repeated across methods.
- **Fail fast, guard early.** Validate inputs and handle error branches at
  the top of a method with early returns; keep the happy path unindented.
  Never swallow an error silently — log it and rethrow the domain exception.
- **Immutability by default.** `readonly` fields, `const` locals; mappers
  and helpers are pure functions with no side effects.
- **Keep controllers thin and RESTful.** Nouns for resources, HTTP verbs
  for actions (`GET /products`, `GET /products/:id`, `POST /products`,
  `PATCH /products/:id`, `DELETE /products/:id`); correct status codes via
  Nest defaults or `@HttpCode()`; no business logic, no try/catch that only
  re-wraps errors.
- **Async hygiene.** `async/await` only (no raw `.then()` chains), never
  fire-and-forget a promise without handling rejection, and don't mark a
  method `async` if it doesn't await.
- **Comments explain *why*, not *what*.** Prefer a better name over a
  comment; delete dead code instead of commenting it out.
- **YAGNI.** Don't add speculative parameters, layers, events, or interfaces
  for "future flexibility" that nothing uses today.

## Testing is mandatory

Every controller, service, repository, mapper, and non-trivial DTO you add
or change must ship with a matching `.spec.ts`. This is not optional and not
"nice to have later" — a change isn't done until its unit tests exist and
`npm test` passes. Add integration/e2e tests under `test/` whenever a change
can't be safely verified by mocks alone (new guarded route, new module
wiring, new security-relevant check). See the `nestjs-unit-testing` skill
(`.agents/skills/nestjs-unit-testing/SKILL.md`) for the exact pattern per
layer.

## Security is mandatory

Every new endpoint must sit behind the existing `AuthGuard`, and behind
`@Roles(...)` + `AuthRolesGuard` if it shouldn't be open to every
authenticated user. Never remove or weaken an existing guard to make code
easier to write or test. Public/unauthenticated routes are only acceptable
when that's a deliberate, stated design choice (e.g. health checks).

## Logging

- Every service/repository declares
  `private readonly logger = new Logger(ClassName.name);` and logs
  meaningful actions/errors through it — no `console.log`.
- Log enough to debug and audit (action, id, status, error message) but
  never log secrets: no JWTs, passwords, Supabase service-role keys, or full
  request/response bodies that may carry PII or credentials.

## User-facing messages

Validation and error messages (DTO `message:` options, exception messages
that reach the client) are read by real users, so:

- Plain, simple language a 5th grader understands — no technical jargon,
  no stack traces, no table or class names leaking into the message.
- Speak directly to the user as "you": "Please enter a valid email
  address.", not "Invalid email supplied.".
- Never use emojis in messages, logs, or code.

## Finishing a task

Every finished task must end with a git-ready summary in the final
response, even when you are not asked to commit:

- **Summary** — one line in imperative mood, like a commit title
  (e.g. `add product domain with CRUD endpoints and tests`).
- **Description** — a short body listing what was created/changed, the
  files or layers touched, and any manual steps left for the user.

This gives the user copy-paste material for the commit and a reliable
record of what the task actually did.

## When generating new code with AI, checklist

1. Does a similar domain already exist (`user`, `notification`)? Copy its file
   layout and naming exactly.
2. Did you put Supabase calls only in the repository?
3. Did you add a `<Domain>Mapper` for snake_case ↔ camelCase translation?
4. Did you validate the request shape with a `class-validator` DTO?
5. Did you throw a `<Domain>Exception` (not a raw exception) on failure,
   with a logged error message (no sensitive data)?
6. Did you register the new providers/controllers in a `<Domain>Module` and
   import that module in `app.module.ts`?
7. Is the new endpoint behind `AuthGuard`, with `@Roles(...)` if it should be
   role-restricted?
8. If the repository needs a new table or column, did you add a versioned
   migration in `../supabase/migrations` (with RLS, grants, and policies)
   instead of assuming the schema exists?
9. Did you add unit tests for every controller/service/repository/mapper/DTO
   you touched, and an integration/e2e test if the change introduces a new
   guarded route or cross-layer wiring?
10. Did you avoid touching unrelated existing files? Existing endpoints,
    DTOs, and business logic that weren't part of the request must remain
    untouched.
11. Did you avoid adding new dependencies/libraries unless strictly required
    and approved?

## Skills

Task-oriented, step-by-step recipes live in `.agents/skills/`, one folder per
skill, each following this project's skill format:

```
.agents/skills/{SKILL_NAME}/SKILL.md          # when to use it + steps
.agents/skills/{SKILL_NAME}/resources/        # reference docs, code templates
```

Available skills:

- **`nestjs-crud-domain`** — scaffold a brand-new domain (controller,
  service, repository, mapper, DTO, exception, module + tests).
- **`nestjs-new-endpoint`** — add an endpoint to an existing controller
  without creating a new domain.
- **`nestjs-role-guard`** — apply/verify `AuthGuard` + `@Roles(...)`
  correctly, with guard-specific test patterns.
- **`nestjs-supabase-integration`** — add/extend a repository's Supabase
  queries with correct error handling and mapping.
- **`supabase-migration`** — create a new table/column via a versioned SQL
  migration in `../supabase/migrations` (RLS, grants, policies, naming).
- **`nestjs-unit-testing`** — the exact test pattern for each layer
  (controller, service, repository, mapper, DTO) plus when to add
  integration/e2e tests.

Before generating new code with AI, check whether one of these skills
already covers the task and follow it instead of improvising a new pattern.
