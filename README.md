# Flyers Passport

TypeScript monorepo: a **NestJS + MongoDB** REST API and a **Vite + React** SPA, sharing one error
contract and built to the Flyers Soft design system.

| Path              | What                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `apps/backend`    | NestJS 11 API — Mongoose (repository pattern), Pino, JWT auth, global response envelope and error filter |
| `apps/frontend`   | React 19 SPA — TanStack Query, Axios, Tailwind v4, shadcn/ui, React Hook Form + Zod                      |
| `packages/shared` | `@flyers/shared` — error codes, error/response envelope types, validation rules used by both apps        |

Tooling: pnpm workspaces, Turborepo, TypeScript 5.9 (strict), ESLint 10 (flat config with architecture
and brand rules), Prettier, Jest (backend), Vitest + Testing Library (frontend).

---

## Getting started

**Prerequisites:** Node 22 (`nvm use`), pnpm 10 (`corepack enable`), Docker (for MongoDB).

```bash
# 1. Install dependencies (turbo builds @flyers/shared automatically before dev/test/build)
pnpm install

# 2. Environment files
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
#    Set JWT_SECRET in apps/backend/.env to a random string of 32+ characters:
#    node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

# 3. Start MongoDB (Docker, published on localhost:27018)
pnpm db:up

# 4. Seed demo data (12 users)
pnpm seed

# 5. Run API + web app together (or: pnpm dev:backend / pnpm dev:frontend)
pnpm dev
```

| URL                              |                                          |
| -------------------------------- | ---------------------------------------- |
| http://localhost:5173            | Web app (Vite proxies `/api` to the API) |
| http://localhost:4000/api/v1     | REST API                                 |
| http://localhost:4000/api/health | Health probe (503 when MongoDB is down)  |
| http://localhost:4000/api/docs   | Swagger UI (non-production only)         |

**Seeded accounts** (password `Passw0rd!`): `admin@flyers.dev` (admin), `member@flyers.dev` (member).

> MongoDB is published on **27018**, not 27017, so it never collides with another local Mongo.
> To use your own instance, change `MONGODB_URI` in `apps/backend/.env`.

### Everyday commands (from the repo root)

| Command                                                   | Does                                           |
| --------------------------------------------------------- | ---------------------------------------------- |
| `pnpm dev`                                                | API (watch) + web app (HMR)                    |
| `pnpm build`                                              | Builds shared → backend → frontend             |
| `pnpm typecheck`                                          | `tsc` in every package                         |
| `pnpm lint`                                               | ESLint, including architecture and brand rules |
| `pnpm test`                                               | Jest (backend) + Vitest (frontend)             |
| `pnpm format` / `pnpm format:check`                       | Prettier                                       |
| `pnpm seed`                                               | Runs every feature seeder (idempotent)         |
| `pnpm --filter @flyers/backend seed:fresh`                | Wipes seeded collections, then seeds           |
| `pnpm --filter @flyers/backend seed users`                | Runs only the named seeders                    |
| `pnpm --filter @flyers/backend gen:feature <plural-name>` | Scaffolds a backend feature (see below)        |
| `pnpm db:up` / `pnpm db:down`                             | Start / stop MongoDB                           |

---

## API contract

Every response uses one envelope. Types live in `packages/shared/src/api`.

```jsonc
// Success
{ "success": true, "statusCode": 200, "message": "Users fetched",
  "data": [ … ], "meta": { "page": 1, "limit": 20, "total": 12, "totalPages": 1, … },
  "timestamp": "2026-01-01T00:00:00.000Z" }

// Error
{ "success": false, "statusCode": 409, "errorCode": "USER_EMAIL_TAKEN",
  "message": "Email is already in use.",
  "details": [{ "field": "email", "message": "Email is already in use." }],
  "timestamp": "…", "path": "/api/v1/users", "requestId": "b792a350-…" }
```

- `errorCode` comes from the registry in `packages/shared/src/errors` (status + default message per
  code). Add new codes there; both apps pick them up.
- `details` is a list of `{ field, message }` for validation and duplicate-key errors — the frontend maps
  it onto form fields.
- Every response carries an `x-request-id` header (incoming one is reused), also logged by Pino.

---

## Backend (`apps/backend/src`)

```
configs/            env validation (zod) + typed config factories: app, database, logger, cors, auth, external services
external-services/  third-party integrations behind injectable services (http client, mailer: console/Resend)
common/             interceptors, exception filter + error mapping, pipes, guards, decorators, base repository, DTO utils
database/           Mongoose connection module, seed runner
features/<name>/
  controllers/      HTTP only: parse input, call service, map to response DTO
  services/         business rules; throw AppException(ErrorCode.X)
  repositories/     the only code that touches Mongoose models (extends BaseRepository)
  dto/              request/response DTOs with class-validator decorators
  types/            feature types and enums
  __tests__/        Jest specs (unit + HTTP-level via createTestApp)
  __seed__/         fixtures + idempotent seeder registered in database/seed.ts
  <name>.module.ts
  index.ts          the feature's public surface
```

Reference features: **users** (complete CRUD, roles, pagination, seed, tests), **auth** (login/register/me,
JWT), **health** (readiness probe).

**Request pipeline:** helmet → body parser (1 MB, malformed JSON → `BAD_REQUEST`) → Pino request logging
→ `JwtAuthGuard` (global; opt out with `@Public()`) → `RolesGuard` (`@Roles('admin')`) → `ValidationPipe`
(`whitelist`, `forbidNonWhitelisted`, `transform`) → `TimeoutInterceptor` → `ResponseInterceptor`
(envelope; `@ResponseMessage()`, `@SkipEnvelope()`) → `AllExceptionsFilter` (HttpException, validation,
Mongo duplicate key/cast/validation, unknown errors — internals hidden in production).

**Rules (ESLint-enforced):**

- Features import other features only through `../../<feature>` (their `index.ts`).
- Controllers and services never import `mongoose`/`@nestjs/mongoose` — go through the repository.
- Vendor SDKs (`axios`, `resend`, `stripe`, …) only in `external-services/`.

### Add a backend feature

```bash
pnpm --filter @flyers/backend gen:feature projects            # singular derived: project
pnpm --filter @flyers/backend gen:feature categories --singular category
```

It creates the full folder layout with a working CRUD slice on a `name` field (schema, repository,
service, controller, DTOs, types, seeder, spec), registers the module in `app.module.ts` and the seeder in
`database/seed.ts`. Then shape the schema/DTOs to your domain and add any feature error codes to
`packages/shared`.

---

## Frontend (`apps/frontend/src`)

```
app/            providers (QueryClient, Tooltip), App
router/         route registry, PublicRouter (guest guard), PrivateRouter (auth + role guards, app shell)
components/
  ui/           shadcn/ui primitives, re-skinned to the brand
  common/       shared composites (PageHeader, EmptyState, TextFormField, BrandLogo…)
  layout/       RootLayout, PublicLayout, PrivateLayout
  feedback/     GlobalErrorDialog, route progress, skeletons, error/404 screens
lib/            http client + ApiError, error presentation, query client, form helpers, stores
configs/        validated import.meta.env
styles/         globals.css — brand tokens → Tailwind theme → shadcn variables
features/<name>/
  components/   feature UI (built from ui/ + common/)
  pages/        route-level pages (lazy-loaded)
  types/        domain types + Zod schemas
  apis/         endpoint functions + React Query hooks and query keys
  routes/       AppRoute[]: path, access (public | guest | private), roles, title, nav, lazy page
  index.ts      public surface: routes, hooks, types other features may use
```

Reference features: **auth** (login, register), **dashboard**, **users** (list with search/filter/pagination,
detail, create/delete with server-side validation shown inline).

### Errors, in one paragraph

The Axios client converts every failure into an `ApiError` (`status`, `code`, `message`, `details`,
`requestId`). React Query's `QueryCache`/`MutationCache` route it by `meta.errorMode`:
`global` (default) → branded Sonner toast; `fields` → field issues stay inline via `applyServerErrors`,
nothing pops up; `manual` → the component handles it. Blocking errors (offline, service unavailable,
session expired) always open the global `AlertDialog`. Details and copy rules:
[`apps/frontend/DESIGN_GUIDELINES.md` §9](apps/frontend/DESIGN_GUIDELINES.md#9-errors--feedback).

```tsx
const createUser = useMutation({
  mutationFn: usersApi.create,
  meta: { errorMode: 'fields', successMessage: 'User created' },
});

createUser.mutate(values, {
  onError: (error) =>
    applyServerErrors(error, form.setError, {
      fields: ['name', 'email', 'password', 'role', 'status'],
    }),
});
```

### Add a frontend feature

1. Create `src/features/<name>/{components,pages,types,apis,routes}` and `index.ts`.
2. Put endpoint calls in `apis/<name>.api.ts` (using `api` from `@/lib/http`) and hooks + query keys in
   `apis/<name>.queries.ts`.
3. Declare routes in `routes/<name>.routes.ts` with `access: 'private' | 'guest' | 'public'`, optional
   `roles` and `nav`, and `lazy: lazyPage(() => import('../pages/x-page'), 'XPage')`.
4. Export the routes (and anything other features need) from `index.ts`, then add them to
   `src/router/registry.ts`. The private shell picks up `nav` entries automatically.
5. Build the UI with `@/components/ui` and `@/components/common` following
   [DESIGN_GUIDELINES.md](apps/frontend/DESIGN_GUIDELINES.md); `pnpm lint` catches raw colours,
   inline styles, other UI libraries and deep imports.

---

## Production notes

- Set `NODE_ENV=production`, `LOG_PRETTY=false`, a strong `JWT_SECRET`, real `CORS_ORIGINS`, and
  `MAIL_PROVIDER=resend` with `RESEND_API_KEY` if you send email. The API refuses to start with invalid env.
- `pnpm build`, then `node apps/backend/dist/main.js`; serve `apps/frontend/dist` from a static host and
  route `/api` to the API (or set `VITE_API_BASE_URL` to its absolute URL at build time).
- The access token is kept in `localStorage` for simplicity. For stricter environments move it to an
  `httpOnly` cookie with refresh-token rotation.
- `pnpm seed` refuses to run when `NODE_ENV=production`.
