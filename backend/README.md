# TechPath Backend

Phase 0 CommonJS Node.js + Express 5 + Prisma 7.10.1 backend foundation.

## Architecture Convention: Feature-Based Modular Monolith

Every backend feature lives as a self-contained module under `src/modules/<feature-name>/`. Global `controllers/`, `services/`, `repositories/`, `routes/`, or `validators/` folders must **not** be created for feature business logic.

```text
backend/
├── prisma/
│   └── schema.prisma             # Baseline PostgreSQL datasource + prisma-client (.cts -> .cjs)
├── prisma.config.cjs             # Prisma 7 CLI configuration
├── scripts/
│   └── compile-prisma-client.js  # Compiles generated .cts files to CommonJS .cjs via esbuild
├── src/
│   ├── app.js                    # Express app factory (no listener side effects)
│   ├── server.js                 # Server bootstrap and graceful shutdown
│   ├── config/
│   │   ├── env.js                # Zod-validated environment config
│   │   └── prisma.js             # PrismaClient (.cjs) + @prisma/adapter-pg pool factory
│   ├── shared/
│   │   ├── errors/               # AppError and centralized errorHandler
│   │   ├── middleware/           # Cross-cutting middleware (requestLogger, notFound, validateRequest)
│   │   └── utils/                # Shared non-domain utilities (structured logger)
│   └── modules/
│       └── health/               # Phase 0 operational health module
│           ├── health.routes.js
│           ├── health.controller.js
│           ├── health.service.js
│           ├── health.repository.js
│           ├── health.validation.js
│           └── tests/
│               └── health.test.js
└── tests/
    └── prisma-client.test.js     # Prisma 7 CJS .cts + adapter compatibility test
```

### Rules for Future Features

When adding a new feature slice (for example `auth`, `users`, `tracks`, `assessments`, `recommendations`, or `roadmaps`):

1. Create `src/modules/<feature>/` containing only the files the feature needs (`<feature>.routes.js`, `<feature>.controller.js`, `<feature>.service.js`, `<feature>.repository.js`, `<feature>.validation.js`, and `tests/`).
2. Keep feature business logic, database queries, validation schemas, and tests inside the owning module.
3. Mount the module router under `/api/v1/<feature>` in `src/app.js`.
4. Keep genuinely cross-cutting infrastructure (env config, Prisma client factory, global error handling, request logging, generic validation helper) in `src/config/` and `src/shared/`.

## Verification Commands

```powershell
& "C:\Program Files\nodejs\npm.cmd" run prisma:validate
& "C:\Program Files\nodejs\npm.cmd" run prisma:generate
& "C:\Program Files\nodejs\npm.cmd" run check
& "C:\Program Files\nodejs\npm.cmd" test
```
# Backend

Express 5 API using feature-owned modules and Prisma 7's generated CommonJS client.

## Commands

- `npm run dev --workspace backend` — watch API server on port 4000
- `npm run test --workspace backend` — Jest/Supertest checks
- `npm run integration:db --workspace backend` — exercise registration, assessment, roadmaps/progress, and admin catalog changes against the configured PostgreSQL database; temporary test records are deleted afterward
- `npm run check:backend` — JavaScript syntax checks
- `npm run prisma:validate` — schema validation
- `npm run prisma:generate` — generate and compile Prisma client files
- `npm run db:migrate --workspace backend` — apply checked-in migrations
- `npm run db:seed --workspace backend` — seed the reviewed catalog with pricing, language, and difficulty metadata

## Modules

- `modules/auth`: registration, login, logout, user profile/preferences, JWT verification
- `modules/tracks`: track-family catalog, admin editing, deterministic weighted recommendations
- `modules/resources`: searchable verified resources and administrator curation
- `modules/assessments`: versioned adaptive placement, saved answer history, and measured skill levels
- `modules/learning`: roadmap creation/detail, user progress, self-reported skills, dashboard
- `modules/health`: liveness and database readiness

## API behavior

Requests are validated with Zod. Errors use `{ error: { code, message, details?, requestId? } }`. Registration/login return `{ user, token }`; send the token as a Bearer authorization header. The `/auth/logout` endpoint is stateless: clients must discard their token. Tokens expire after 12 hours. Production requires a high-entropy `JWT_SECRET`.

Catalog browsing is public. Resource search combines type, level, language, pricing, provider, family, and text filters with AND and returns pagination metadata. Admin track/resource write routes require an administrator token. The first administrator is configured through `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` when running the seed command. The password is never logged by the seed process. Recommendations use configurable 25/30/20/15/10 weights, require assessed prerequisite evidence before an advanced track is surfaced, and skip lower levels already demonstrated in that family. Assessment bank version 3 uses three questions per difficulty band and requires two correct answers to progress.
