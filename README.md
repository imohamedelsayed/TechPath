# TechPath

TechPath helps learners choose a technology track, follow an ordered roadmap, use curated learning resources, and track their progress. It is a JavaScript/CommonJS Express API and a React/Vite frontend backed by PostgreSQL and Prisma.

## Requirements

- Node.js 26.15.0 or newer in the 26 line; npm
- PostgreSQL configured through `backend/.env`; the current local setup has been verified against PostgreSQL 19.0.

## Local setup

From PowerShell in the project root:

```powershell
npm.cmd install
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Set a unique `JWT_SECRET` in `backend/.env`. Point `DATABASE_URL` to a PostgreSQL database you own. If you want an administrator account, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`; the seed script creates or promotes only that account. Never commit `.env` files.

Apply the checked-in migration and seed the catalog:

```powershell
npm.cmd run prisma:validate
npm.cmd run prisma:generate
npm.cmd run db:migrate --workspace backend
npm.cmd run db:seed --workspace backend
```

The seed includes 21 technology families with beginner, intermediate, and advanced levels, ordered learning stages, reusable skills, assessment questions, and reviewed resources with access evidence. Each family has at least 15 linked resources across the nine supported formats; language and pricing labels help learners choose free, freemium, or paid material.

## Run

Start each process in a separate terminal:

```powershell
npm.cmd run dev:backend
npm.cmd run dev:frontend
```

Open `http://127.0.0.1:5173`. The Vite development server proxies `/api` to `http://127.0.0.1:4000`.

## Main API

All routes use the `/api/v1` prefix. Authenticated routes accept `Authorization: Bearer <token>`.

| Area | Routes |
|---|---|
| Health | `GET /health/live`, `GET /health/ready` |
| Accounts | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/profile`, `PATCH /auth/password`, `PATCH /auth/preferences` |
| Tracks | `GET /tracks`, `GET /tracks/skills`, `GET /tracks/:slug`, `GET /tracks/recommendations`, admin `POST /tracks`, `PATCH /tracks/:id` |
| Resources | `GET /resources` (filter, sort, and paginate server-side), admin `POST /resources`, `PATCH /resources/:id` |
| Assessment | `GET /assessments/families`, `GET /assessments/history`, `POST /assessments/:familySlug/start`, `POST /assessments/attempts/:id/answer` |
| Learning | `GET /learning/dashboard`, `POST /learning/roadmaps`, `GET /learning/roadmaps/:id`, `PATCH /learning/progress/:topicId`, `PUT /learning/skills/:skillId` |

See [backend/README.md](backend/README.md) for response and error conventions.

## Verify

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run check:backend
npm.cmd run prisma:validate
```

Backend unit/API tests use isolated Prisma fakes. `npm.cmd run integration:db --workspace backend` runs the database-backed learner/admin flow against `DATABASE_URL` and removes its temporary records. Resource list parameters (`sort`, `order`, filters, pagination), account endpoints, error envelopes, and admin validation are documented in [backend/API.md](backend/API.md).

## Structure

```text
backend/src/modules/
  auth/       # accounts, preferences, token auth and tests
  health/     # liveness/readiness endpoints and tests
  learning/   # dashboard, roadmaps, progress and skills
  resources/  # verified-resource search and admin curation
  assessments/# adaptive assessment history and placement
  tracks/     # catalog, admin editing, recommendations and tests
backend/prisma/
  schema.prisma
  migrations/
  seed.js
frontend/src/
  app/        # router and React Query providers
  pages/      # landing, accounts, catalog, dashboard, profile and roadmaps
  api/        # native Fetch API client
```

Feature logic belongs in its owning module. Shared middleware and error handling live in `backend/src/shared`; avoid global controller/service/repository folders.
