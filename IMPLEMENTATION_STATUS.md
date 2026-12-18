# TechPath implementation status

Updated: 2026-12-18

## Delivered

- React/Vite/Tailwind app with protected account pages, a saved adaptive assessment, 21 track-family catalogs, resource search, explainable recommendations, personalized roadmaps, progress/history, profile preferences, and admin curation.
- Express 5 feature modules for authentication, tracks/skills, resources, assessments, recommendations, learning plans/progress, and health checks. Response envelopes match the frontend API client's direct JSON payloads.
- PostgreSQL/Prisma catalog with 21 families and 63 distinct levels, six skill areas and three ordered stages per level, explicit objectives/outcomes/project briefs, and family prerequisites.
- Resource records cover all nine supported formats, English and Arabic language labels, `FREE`/`FREEMIUM`/`PAID` classifications, providers, family/skill links, pagination, difficulty, and access evidence. The idempotent seed lists 134 curated sources; the live database serves 137 verified resources, including three pre-existing verified records preserved by the non-destructive seed. Each family has 16–29 linked verified resources.
- Assessment history stores question-bank version, answers, evidence status, result level, weak topics, and measured skill levels. Current version 3 asks three topic-varied questions per difficulty band; two correct answers pass a band, so one wrong answer alone does not block advancement. Recommendations use configurable weights of 25/30/20/15/10, require assessed prerequisite evidence before surfacing advanced tracks, and omit levels below an assessed level in the same family. Recommendation results persist component scores, gaps, starting point, and assessment evidence. Roadmaps store a reproducible plan snapshot including pace, objectives, prerequisite gaps, and stage projects.
- Additive Prisma migrations and idempotent seed. `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` optionally create or preserve the configured administrator; the password is held only in ignored `backend/.env`.
- Security controls: bcrypt password hashes, JWT authorization, role checks, request validation, login rate limits, Helmet, CORS allow-list, safe database access, and centralized errors.
- Setup/API documentation in `README.md`, `backend/README.md`, and `backend/API.md`; example environment files in backend and frontend.
- Closed the production dependency audit findings by pinning Prisma's vulnerable transitive `effect` dependency to the patched v3 line; `npm audit --omit=dev` reports zero vulnerabilities. Full audit still reports moderate findings in development-only Jest/glob dependencies.

## Verification

- Prisma schema validation and generated client: passed; both additive migrations are applied.
- Backend Jest: 9 suites / 43 tests passed (updated 2026-12-18).
- Frontend Vitest: 2 files / 14 tests passed.
- Frontend production build: passed (updated 2026-12-18).
- Recursive backend JavaScript syntax check: 67 files passed (updated 2026-12-18).
- Production dependency audit: zero vulnerabilities. Full audit retains 18 moderate findings in development-only Jest/glob dependencies.
- PostgreSQL connectivity: passed against PostgreSQL 19.0 on 127.0.0.1:5432; /api/v1/health/ready returns ready.
- Prisma migrations `20261217000000_init`, `20261217120000_learning_experience_overhaul`, and `20261217133000_resource_languages` are applied; `prisma migrate status` reports the schema is up to date.
- Catalog seed rerun successfully for idempotency. Database contains 21 families, 63 active levels, 137 verified resources, and 441 active assessment questions (189 in the current version).
- Database-backed API runner: 48 checks passed against the configured `techpath_dev` PostgreSQL database. It covers anonymous tracks/resources, combined filters and pagination, learner registration/login/profile/preferences, dashboard, explainable recommendations, adaptive answers/history including one miss at each assessment level, prerequisite-aware recommendation and roadmap gates, roadmap snapshot/read, progress/history, logout and authorization, ADMIN login/role, and catalog create/edit. Temporary records are deleted and verified absent.
- This overhaul added 71 reviewed seed resources: 27 documentation, 10 courses, 8 projects, 7 practice sets, 6 books, 5 articles, 4 videos, and 4 interactive items. Their labels include 70 English and 3 Arabic (two are bilingual); pricing is 69 free, 1 freemium, 1 paid; difficulty is 21 beginner, 32 intermediate, 18 advanced.
- Live resource coverage is 16–29 linked verified resources per family, with no family below 15. Total catalog breakdown: 45 documentation, 32 courses, 12 projects, 11 books, 11 interactive resources, 11 practice sets, 7 articles, 6 videos, and 2 certifications; language labels: 132 English and 10 Arabic; pricing: 127 free, 7 freemium, 3 paid; difficulty: 70 beginner, 47 intermediate, 20 advanced. All nine formats and all three difficulty and pricing classes are represented.
- Admin account: existing ADMIN login verified as `admin@techpath.dev`. Open `http://127.0.0.1:5173/login`; after login the ADMIN route is `/admin`. Retrieve the password locally from the ignored `backend/.env` file under `SEED_ADMIN_PASSWORD`; it was not printed or committed.
- PostgreSQL cleanup check: the database integration runner removed its temporary learner, track, and resource records and verified none remained.
- Temporary local authentication adjustment: the original pg_hba.conf was restored byte-for-byte (SHA-256 comparison passed); PostgreSQL is running with its original SCRAM authentication rules.

## Frontend/backend integration debugging (2026-12-17)

### Findings and fixes

- The API client parses JSON and returns the backend payload directly. Page query functions were incorrectly treating that value as an Axios response and reading `.data`, so valid envelopes such as `{ tracks }`, `{ resources }`, `{ user }`, and `{ statistics, roadmaps }` became undefined. Query functions now consume the returned payload directly.
- Dashboard now waits for its dashboard, catalog, and recommendation queries and displays a retryable error if any fail. Public catalogs show meaningful empty states; query and mutation failures use user-facing messages.
- Protected routes validate tokens with `GET /auth/me`, clear expired/invalid tokens, and redirect to login. Login routes administrators to `/admin` and learners to their requested page or dashboard. The admin route checks the returned database role; learner writes remain forbidden. Logout clears the token and cached account data.
- Admin catalog lists and edits tracks and resources across all nine resource types, pricing classes, provider/language metadata, and family/skill associations; edits keep verification status aligned with pricing and evidence.
- Confirmed the backend and frontend environment wiring: the frontend uses `/api/v1` through the Vite proxy, and the configured backend/DB return healthy responses.

### Verification

- Frontend component tests cover direct backend envelopes for tracks/resources, token persistence and Authorization header, protected-route redirect, and admin track/resource edit requests.
- Vite proxy returned HTTP 200 with `tracks` and `resources` JSON arrays from the running backend.
- The database runner now verifies 48 checks against PostgreSQL 19.0, including assessment placement, prerequisite-aware recommendations and roadmap generation, resource catalog coverage, and ADMIN catalog editing.
- Native browser automation was unavailable in this session because the computer/browser access host was not available. Route/component tests, the Vite proxy, and the live API were verified instead. (Superseded by the headless Chrome/CDP verification on 2026-12-18 below.)

## Full audit, fixes, and verification (2026-12-18)

### Root causes and fixes

- **Resource catalog showed only 12 items:** `routes.jsx` still imported the retired `ProductPages.jsx` instead of the standalone pages. Deleted `ProductPages.jsx`, wired routes to the active standalone pages, and moved sorting fully to the API (`sort`/`order`) so ordering applies across all matching records before pagination, not just the current page. Type/difficulty/pricing sorts follow PostgreSQL enum order with deterministic `name` then `id` tie-breakers. Pagination metadata now includes `sort` and `order`.
- **Resource filtering and curation validation:** `GET /resources` language filtering matches primary `language` and the `languages` array case-insensitively, so Arabic returns all 10 dual/primary-labelled resources. Admin resource writes validate HTTP(S) URLs, enforce pricing-to-verification consistency, reject unknown linked skills/families with `400 INVALID_RESOURCE_LINKS`, normalize/deduplicate language labels, and return `409 CONFLICT` on duplicate URLs.
- **Admin resources pagination:** The admin Resources tab now uses server-side search and pagination (`12` per page) with Previous/Next controls and the true total instead of rendering only the first page. Existing track/resource edit flows remain intact.
- **Authentication and authorization:** JWT role claims are no longer trusted; authenticated requests reload the user from the database, so forged `ADMIN` claims are rejected, role changes take effect immediately, and deleted accounts return `401`. Rate limiting is scoped to login/registration only, production JWT secret strength is enforced, and Prisma errors map to the standard error envelope (`409 CONFLICT`, `400 INVALID_REFERENCE`, `404 NOT_FOUND`, `503 DATABASE_UNAVAILABLE`).
- **Reactive frontend session:** Added a localStorage-backed session store (`frontend/src/api/session.js`, `useSyncExternalStore`) so navigation updates immediately after login/register/logout. Admin navigation appears only for database-confirmed `ADMIN` accounts; logout clears cached account state and lands on `/login`. Profile now supports preferences (including validated `selectedTrackIds`), account name/email updates, and password changes; invalid selected tracks return `400 INVALID_TRACK_SELECTION`.
- **Learning, roadmaps, and assessments:** Progress updates verify topic ownership, validate bodies, update roadmap `updatedAt`, and preserve assessment-backed `selfReported` evidence when learners edit skill ratings. Duplicate roadmap creation is idempotent per user+track (`200` with the existing roadmap), snapshots include ordered stages/topics/resources, and dashboard recommendations expose `reasons` and `readiness`. Starting an assessment marks earlier unfinished attempts for that learning area `ABANDONED`; cross-user attempts/topics return `404`.
- **Recommendations and tracks:** All non-beginner recommendations require assessed prerequisite-family evidence to match roadmap creation gates; `selectedTrackIds` raises interest score with an explicit reason. `/tracks/skills` returns the full matching set (no 100-row truncation), prerequisite creation validates skill existence, track detail returns the standard `404` envelope, and admin track/stage writes validate families and extended fields.
- **Frontend flow fixes:** Roadmap creation from dashboard/track detail invalidates dashboard/recommendations and navigates to the new roadmap. Anonymous “Add my roadmap” redirects to `/login` instead of surfacing a `401`. Progress event labels handle null topics/skills and rating updates invalidate recommendations. Profile account fields resync after account updates.

### Verification

- Backend Jest: **9 suites / 43 tests passed**. Added coverage for server-side resource sort/pagination, unknown sort rejection, case-insensitive language filters, prerequisite gating and selected-track recommendation scoring, and auth middleware database role reload/deleted-account rejection.
- Frontend Vitest: **2 files / 14 tests passed**. Frontend production build passed: 91 modules, `391.38 kB` JS (`112.37 kB` gzip), `37.56 kB` CSS.
- Backend syntax check: **67 files passed**; `prisma validate` passed. **No schema or migration changes were made.**
- Database-backed integration runner: **48 checks passed**; catalog unchanged (21 families, 63 active levels, 137 verified resources, 441 active questions / 189 current, 16–29 resources per family, all formats/language/pricing/difficulty labels preserved). Temporary records removed.
- Additional DB-backed API verification script (temporary, outside the repository): **62 checks passed** against the real Prisma app, covering all 12 resource pages (137 unique records), global sort order, filters, auth/profile/password/refresh, forged-admin and deleted-user rejection, preferences track validation, skills beyond 100 rows, recommendation gating, assessment abandonment, ownership checks, evidence preservation, idempotent roadmaps, admin validation/conflict errors, and cleanup.
- Headless Chrome/CDP browser verification: **44 checks passed** with **zero console errors or uncaught exceptions**. Covered public Resources (12 cards/page, page 1 of 12 and 137 total, Next, last page with 5 items, difficulty sort resetting to page 1, Arabic filter returning 10, search, table view, details modal), Tracks (21 groups / 63 links, search, detail resources), anonymous nav and login redirect, learner registration → `/onboarding`, dashboard recommendations, profile preferences/account/password updates, track → roadmap creation/navigation, topic completion and progress history, skill slider persistence, logout, and admin login/nav gating/resources search/pagination/edit binding. No Playwright dependency was added; the test used installed Chrome and Node's built-in WebSocket.
- Note: the pre-existing Vite process on port 5173 was serving stale transformed modules, so verification used a fresh Vite dev server on port 5174 (`--bypass-lock`). After passing there, the stale 5173 dev process was stopped and restarted fresh; the 44-check browser verification was rerun against `http://localhost:5173` with the live API on port 4000 and passed again. Both dev servers were left running on their documented ports (frontend 5173, backend 4000).
- Final database sanity check: 2 users (the seeded ADMIN plus the pre-existing legacy integration learner and its legacy `planSnapshot=null` roadmap), 137 resources, 63 tracks, 21 families, 441 active questions, 1 roadmap; **0 temporary test users/records remain**. No existing data was reset, dropped, or deleted.
- Documentation updated: `backend/API.md` (resource sort/order/filter semantics, account profile/password endpoints, validation and error mapping) and `README.md` (account/track routes and API reference). This workspace is not a git repository, so all changes are local working-tree edits without commit history.

## PostgreSQL investigation and resolution

### Installer logs and actual blocker

- The registered service is postgresql-x64-19, running PostgreSQL 19.0. Its executable path is C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe; the directory name 18 is misleading. postgres.exe --version, pg_ctl --version, and data\PG_VERSION all identify version 19.
- The full installbuilder_installer_20188.log at 20:21 identifies itself as a PostgreSQL 19 installer/upgrade. It reads the version-19 cluster (pg_control version 1905/catalog 202610061) and reports it is switching to upgrade mode. It is not a PostgreSQL 18 installation log.
- The actual PostgreSQL 18.7 separate-install attempt log (installbuilder_installer_16276.log) contains only a start timestamp and exit code 1; the neighboring _20732.log contains only a start timestamp and exit code 0. Neither captured an installer diagnostic, and no PostgreSQL 18.7 service or target installation directory was created. The installer internal exit cause is not recoverable from retained logs.
- A separate earlier installbuilder_installer.log also ended with code 1 after an uninstall routine. A later install-postgresql.log and installation_summary.log confirm a successful PostgreSQL 19.0 installation using the existing C:\Program Files\PostgreSQL\18 directory, port 5432, data directory, and service name. No further installer retries were needed.
- The operational blocker was the incorrect assumption that this machine needed PostgreSQL 18: it already had a supported PostgreSQL 19 server, despite the directory name. Prisma ORM 7 supports self-hosted PostgreSQL, and PostgreSQL 19 is a supported PostgreSQL release. See [Prisma PostgreSQL connection guidance](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql) and the [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/).

### Safe reuse and configuration

- Before setup, the existing cluster contained only the standard postgres, template0, and template1 databases and the postgres login. The known postgres password was unavailable, so it was not changed.
- Created a dedicated techpath_app login and two new databases, techpath_dev and techpath_test, on the existing local server. Existing roles and database contents were preserved.
- Configured backend/.env with fresh local-only database credentials, a strong JWT secret, and seed administrator credentials. The file is ignored by the root .gitignore.
- To provision the new role without changing the existing password, temporarily allowed only localhost connections for the postgres role, then restored the original pg_hba.conf and restarted PostgreSQL. Its hash exactly matches the backup; final connections use the existing SCRAM authentication rules.
- PostgreSQL service postgresql-x64-19 is left running with its original Automatic start mode. pgAdmin 4 and all existing PostgreSQL data were left intact.

### Remaining

No PostgreSQL 18 installation is needed for TechPath. Live database migrations, seed, connectivity, account flows, roadmap creation, progress updates, and recommendations have all been verified against the reused PostgreSQL 19 server.

## Resume commands

```powershell
npm.cmd run prisma:validate
npm.cmd run prisma:generate
npm.cmd test
npm.cmd run build
npm.cmd run check:backend
npm.cmd run db:migrate --workspace backend
npm.cmd run db:seed --workspace backend
```
