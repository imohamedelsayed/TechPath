# TechPath Planning Findings & Decisions

Planning scope: complete technical blueprint only. No application source, dependencies, database migrations, external integrations, or application tests were created or run.

## 1. Requirements Analysis
### Confirmed requirements
The product helps learners choose technology tracks, assess knowledge, identify skill gaps, and follow a personalized roadmap.

| Area | Confirmed requirement |
|---|---|
| Audience and purpose | University students and other learners select a technology track, assess knowledge, identify skill gaps, and follow a personalized roadmap. |
| Inputs | Track, per-skill knowledge, quiz results, an optional goal note, weekly hours, and preferred language. |
| Resources | Curated learning resources whose relevant learning content is available without payment: courses, videos, books, official documentation, and technical articles. |
| Recommendation | Hybrid rule-based and content-based matching. No ML, LLM, paid API/service, payment gateway, billing, subscription, or monetization functionality. Logic is JavaScript. |
| Scale | Medium university project and small team; prefer modular monolith. |
| Proposed stack | React/JavaScript/Tailwind/React Router/TanStack Query/React Hook Form/Zod; Node.js/Express/CommonJS/JavaScript; PostgreSQL/Prisma; JWT/bcrypt/RBAC; Jest/Supertest/Postman; Git/GitHub/ESLint/Prettier. |
| Constraints | Planning only; no app code, packages, migrations, React app, Express server, or app tests. |

### Assumptions and confirmations

| Topic | Current scope/decision | Remaining item |
|---|---|---|
| Accounts | Basic email/password account, short-lived access token, rotating refresh session, profile, learner/admin roles; public catalog browsing. | Decide account deletion and data-retention policy before production. Social sign-in, email verification, password reset, MFA, and notifications are outside v1. |
| Roles | Learner and administrator only. Admins curate catalog content; learners manage their own profile, progress, and evidence. | None for v1; no faculty review role. |
| Track goal | Each TrackSkill has target proficiency and estimated effort; no overall track level replaces skill levels. | Who authors target bands and hours. |
| Access | All plans, services, and learning resources in the product are free. Admins verify access before publishing; paid resources are never published. No pricing catalog/filter is retained. | None; unpublish a resource if the free-access check fails. |
| Assessment | Multiple-choice question tied to one skill/difficulty; automatic difficulty-weighted scoring. | Before Assessment slice, decide whether submit requires every required answer or how unanswered questions score. Instructor-scored assessment is outside v1. |
| Practical evidence | Learners create, update, remove, and self-verify their own evidence. Self-verification is a learner statement, not independent review or a credential. | None for v1; no administrator/faculty verification workflow. |
| Goal | Optional free-text note stored with learner preferences and shown back to the learner. It does not change targets, scoring, ranking, or roadmap generation. | None for v1. |
| Language | One preferred language; soft ranking preference. | Whether multiple languages are needed. |
| Deployment | React static build + REST API; hosting undecided. | Hosting, domain, backup and retention needs. |
| Email | No email service assumed. | None for v1; verification/reset email features are out of scope. |
| Bands | Beginner 0–39; Intermediate 40–74; Advanced 75–100; no evidence is Unknown. Configurable/versioned and calibrated with pilot data. | Approve or provide rubric. |
| Prisma/module format | Keep authored backend code JavaScript/CommonJS. Use stable Prisma ORM 7 and its current `prisma-client` generator with `moduleFormat = "cjs"`, explicit output, and `.cts` generated files. Use Node.js 24.12+ built-in type stripping for erasable generated TypeScript; application code remains JavaScript. | Phase 0 must prove client generation, CommonJS loading, adapter connection, and migration commands before feature slices. If generated output requires non-erasable TypeScript or a separate compiler, stop and request an owner decision rather than silently changing the backend language. |

### Requirements, roles, journeys, scope

Learner functions: register/sign in/out; manage profile/preferences; browse track/skills/free resources; choose track, goal note, hours, and language; assess each skill separately using self-rating, quiz, optional project evidence; manage and self-verify their evidence; see score/band/confidence/source/gap; view ranked resources and dependency-ordered roadmap; update progress; regenerate without losing completion.

Admin functions: manage tracks, skills, track mappings/targets, prerequisites, assessments/questions, resources/mappings; review data coverage; protected role bootstrap/assignment.

System functions: retain provenance, calculate per-skill level/uncertainty, reject cycles, filter/rank deterministically, snapshot roadmaps, keep progress separate from roadmap, validate all input/ownership/roles, explain recommendations.

Journeys:
1. New learner: catalog → register → select track/preferences → self-rate or quiz → gaps → roadmap → start first phase.
2. Returning learner: dashboard → continue → open resource → update progress → retake quiz → regenerate without progress loss.
3. Public visitor: browse and inspect catalog without account.
4. Admin: edit tracks/skills/graph → validate → curate questions/resources → publish → inspect coverage.
5. Incomplete profile: provisional roadmap; unknown skills labeled “not assessed,” not measured Beginner.

V1 includes accounts, curated catalog, self/quiz/practical evidence, per-skill evaluation, scoring, graph, roadmap/progress, admin curation, security, tests. Out of scope: ML/LLM/chat, scraping, paid catalog APIs/payment, hosted content, social, certificates, gamification, native app, tenants, analytics warehouse, email/notifications/calendar, instructor grading, microservices.

Non-functional targets: deterministic explainable scores; pilot p95 <2s ordinary API and <3s recommendation/roadmap; hashed passwords, revocable refresh, least privilege, input validation, safe errors; minimize stored PII; semantic keyboard-accessible responsive UX; modular monolith; audit attempts/evidence/roadmap/catalog updates; portable PostgreSQL.

## 2. Stack Evaluation

| Item | Decision |
|---|---|
| React + JavaScript | Keep; fits authenticated dashboard and modest SEO needs. |
| Vite | Add only as SPA build/dev tool. React recommends frameworks for many new apps but documents a from-scratch option when a framework does not fit. A separate Express REST API/dashboard justifies a small SPA; do not add another server framework. |
| Tailwind | Keep; use small design-token convention. |
| React Router | Keep; route guards improve UX, API authorization remains authoritative. |
| TanStack Query | Keep for remote cache/loading/error/retry/invalidation; no duplicate global server cache. |
| React Hook Form + Zod | Keep for form UX; validate again at API boundary. |
| Node + Express | Keep, target Express 5; suitable small REST API. |
| CommonJS JavaScript | Keep as confirmed. Use Node.js 24.12+ and Prisma ORM 7's current `prisma-client` generator configured for CommonJS output (`moduleFormat = "cjs"`, `generatedFileExtension = "cts"`, `importFileExtension = "cts"`). Node's built-in TypeScript type stripping is stable from 24.12; generated client syntax must remain erasable. Validate this setup in Phase 0. |
| PostgreSQL + Prisma | Keep; relationships/constraints/transactions fit. Pin stable Prisma ORM 7, PostgreSQL 18, and the required PostgreSQL driver adapter (for example `pg` + `@prisma/adapter-pg`). Use an explicit generated-client output path. Do not select Prisma 8 RC or deprecated `prisma-client-js`. |
| JWT/bcrypt/RBAC | Keep with rotating, revocable refresh sessions and two seeded roles. |
| Jest/Supertest | Keep for CommonJS unit/integration/API checks. Add focused React component tests using a DOM testing helper in the frontend test scope; this is a test utility, not a runtime framework. |
| Postman | Optional manual collection, not runtime or automated-test replacement. |
| Git/GitHub/ESLint/Prettier | Keep. Git is unavailable in PATH here, so repository status could not be inspected. |

## 3. System Architecture

### High-level diagram

```mermaid
flowchart LR
  Browser[React SPA: learner/admin] -->|HTTPS JSON REST /api/v1| API[Express modular monolith]
  API --> Auth[Authentication and RBAC]
  API --> Modules[Catalog, assessments, progress, roadmaps]
  Modules --> Reco[Deterministic JavaScript recommendation service]
  Modules --> Prisma[Prisma data access]
  Reco --> Prisma
  Prisma --> DB[(PostgreSQL)]
  Admin[Administrator] --> Browser
  Links[Curated external learning URLs] -. opened by learner .-> Browser
```

Deploy one React static build, Express API process, PostgreSQL. Local dev may use separate ports; production CORS allowlists frontend origin. No queue/cache/search cluster/ML provider is needed initially. Load relevant graph/catalog in bounded queries, calculate in API memory.

### Frontend architecture

```mermaid
flowchart TD
  App[App and router] --> Public[Public layout]
  App --> Learner[Authenticated layout]
  App --> Admin[Admin layout]
  Public --> Catalog[Tracks and resources]
  Learner --> Dashboard[Dashboard]
  Learner --> Profile[Profile/preferences]
  Learner --> Assess[Assessment]
  Learner --> Results[Skill results/gaps]
  Learner --> Roadmap[Roadmap/progress]
  Admin --> TrackEdit[Track/skill editor]
  Admin --> Graph[Prerequisite editor]
  Admin --> Quiz[Question editor]
  Admin --> Resource[Resource editor]
  Assess --> Forms[React Hook Form + Zod]
  Catalog --> Query[TanStack Query]
  Results --> Query
  Roadmap --> Query
  Query --> API[API client/error mapping]
```

Organize by feature; shared components are accessible primitives, not another domain layer. TanStack Query owns server state; local form/component state owns UI state. Redux is unnecessary.

### Backend architecture

```mermaid
flowchart LR
  Routes[Express routes] --> MW[Request ID, validation, auth, RBAC, errors]
  MW --> Controllers[Thin controllers]
  Controllers --> Services[Business services]
  Services --> Auth[Auth]
  Services --> Catalog[Catalog and graph]
  Services --> Assess[Assessment and evidence]
  Services --> Reco[Gap, ranking, sorting]
  Services --> Roadmap[Snapshot generation]
  Services --> Progress[Per-skill progress]
  Auth --> Data[Prisma access]
  Catalog --> Data
  Assess --> Data
  Reco --> Data
  Roadmap --> Reco
  Roadmap --> Data
  Progress --> Data
  Data --> DB[(PostgreSQL)]
```

Controllers map HTTP/status/DTOs; services own rules and transactions. Add repositories only for complex reusable queries. Recommendation functions are mostly pure JavaScript accepting plain data/config.

### Feature-by-feature module contracts

The backend and frontend are organized around independently reviewable vertical features. Each feature owns its validators, business rules, API DTOs, UI states, and tests. Cross-feature calls use exported service functions and plain DTOs; modules do not import each other's database internals or create circular dependencies. The shared middleware owns authentication, role checks, request IDs, and common error mapping. Admin URLs are hosted by the domain module that owns the edited data; `admin` is a role and page grouping, not a second copy of catalog business logic. This supports Vibe Coding by keeping each change bounded to one feature contract, with a known dependency list and acceptance checks that can be reviewed before the next slice begins.

#### Feature 1 — Basic account and learner profile

- **Purpose:** Register and authenticate learners/admins, maintain a minimal profile and preferences, and protect private learner records.
- **Business logic:** Normalize email; hash/verify passwords; learner role only on self-registration; issue short-lived access JWT and rotate/revoke refresh sessions; store an optional goal note as display-only; no email, recovery, social login, MFA, billing, or subscription workflow in v1.
- **Database entities and relationships:** User 1:M AuthSession; User M:N Role through UserRole; User 1:1 UserPreference; UserPreference optionally references Track.
- **Backend API endpoints:** `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`; `GET/PATCH /users/me`; `PATCH /users/me/preferences`.
- **Validation rules:** Email normalized and unique; password policy/length enforced; display name and note bounded; selected track must be published; weekly hours within 0.5–80; language tag valid; reject unknown fields and role assignment from client.
- **Authentication and authorization:** Register/login public and rate-limited; refresh cookie plus strict Origin/custom-header check; profile/preferences require the owner; role checks use server-side session claims and DB state.
- **Frontend responsibilities:** Register/login forms, session expiry/logout, profile/preferences form, note label explaining that it does not personalize recommendations, loading/error states.
- **Dependencies:** Phase 0 runtime/config; preferences may refer to Catalog tracks. Catalog browsing itself remains public.
- **Testing requirements:** Password/session rotation/reuse/logout; duplicate email; role escalation denied; ownership; validation boundaries; preference persistence; goal note does not change algorithm inputs.

#### Feature 2 — Track, skill, and prerequisite catalog

- **Purpose:** Provide a public, curated track/skill catalog and a valid dependency graph for gap analysis and roadmaps.
- **Business logic:** Publish/archive tracks and canonical skills; map ordered skills to tracks with target proficiency and objectives; maintain directed prerequisite edges; reject self-edges and cycles transactionally.
- **Database entities and relationships:** Track M:N Skill through TrackSkill; Skill self-M:N through SkillPrerequisite; Assessment may optionally reference Track; resource, question, and roadmap features reference canonical Skill/Track IDs.
- **Backend API endpoints:** Public `GET /tracks`, `GET /tracks/:trackId`, `GET /skills/:skillId`; admin `GET/POST /admin/tracks`, `PATCH/POST archive /admin/tracks/:trackId`, `GET/POST /admin/skills`, `PATCH/POST archive /admin/skills/:skillId`, `PUT /admin/tracks/:trackId/skills`, `POST/DELETE /admin/skills/:skillId/prerequisites/:prerequisiteSkillId`.
- **Validation rules:** Slugs unique; positions positive/unique within track; target proficiency valid; estimates positive when present; referenced records active; reject cycles and changes that invalidate published assessments/roadmaps.
- **Authentication and authorization:** Public read only for published content; admin role required for create/update/archive/graph changes.
- **Frontend responsibilities:** Public track/skill detail and prerequisites; accessible admin editor with text controls, validation and cycle errors; no drag-only graph editing.
- **Dependencies:** Phase 0; Account role middleware for writes. Resources, Assessments, Recommendations, and Roadmaps depend on stable canonical IDs.
- **Testing requirements:** Public/draft visibility; slug/position constraints; cycle and concurrent edge insertion; archive conflicts; ordering; keyboard accessibility of graph controls.

#### Feature 3 — Free learning-resource catalog

- **Purpose:** Curate external learning resources that are accessible without payment and map each resource to skills.
- **Business logic:** Admin creates draft metadata/mappings, verifies the relevant content is free, publishes, and rechecks periodically. Any resource requiring payment is rejected or unpublished. Store only free-access verification provenance, never a paid/free/unknown price category or amount.
- **Database entities and relationships:** LearningResource M:N Skill through ResourceSkill; free_access_verified_by refers to User, while free_access_verified_at and free_access_evidence_url capture the verification; RoadmapSkillResource snapshots eligible resource selection.
- **Backend API endpoints:** Public `GET /resources`, `GET /resources/:resourceId`; admin `GET/POST /admin/resources`, `PATCH /admin/resources/:resourceId`, `POST /admin/resources/:resourceId/verify-free-access`, `/publish`, `/archive`; admin `GET /admin/catalog/coverage`.
- **Validation rules:** HTTP(S) URL only; required title/description/type and at least one active skill mapping; relevance 0–1; publish only with free-access check; resource URL/access changes clear verification; paid access is not a publishable state.
- **Authentication and authorization:** Public read only for published and free-verified records; admin role required to curate or verify; learners never write catalog data.
- **Frontend responsibilities:** Public searchable/filterable catalog by track, skill, type, difficulty, and language; show access-check date without a price badge; admin form exposes free-access source/note and verification state.
- **Dependencies:** Catalog owns Skills; Account supplies admin authorization. Recommendations and Roadmaps consume published verified resources.
- **Testing requirements:** URL validation; free verification required; URL change resets verification; paid resource cannot publish; public draft exclusion; mappings and pagination; external link safety.

#### Feature 4 — Assessment, skill profile, and learner-managed evidence

- **Purpose:** Collect quiz, self-rating, and practical-project evidence per skill, then calculate transparent proficiency and confidence.
- **Business logic:** Serve no answer keys before submit; score answered quiz questions using difficulty weights; incomplete-attempt submission behavior awaits owner decision; combine latest usable evidence using versioned weights; allow the evidence owner to create/edit/delete and self-verify their own practical evidence. Self-verification is not independent review and does not raise the score.
- **Database entities and relationships:** Assessment M:N Question through AssessmentQuestion; Question belongs to Skill and owns QuestionOptions; User owns AssessmentAttempts and UserAnswers; SkillEvidence belongs to User and Skill and may reference AssessmentAttempt; UserSkillLevel is the current per-user/per-skill projection.
- **Backend API endpoints:** Public `GET /tracks/:trackId/assessments`; learner `POST /assessment-attempts`, `GET/PUT /assessment-attempts/:id`, `PUT /assessment-attempts/:id/answers/:questionId`, `POST /assessment-attempts/:id/submit`, `GET /assessment-attempts/:id/results`, `PUT /users/me/skills/:skillId/self-assessment`, `POST/PATCH/DELETE /users/me/skills/:skillId/evidence[/:evidenceId]`; admin assessment/question routes listed in the API table.
- **Validation rules:** Assessment/question must be published; selected option must belong to question; one correct option before publish; submitted attempts immutable/idempotent; difficulty weights Beginner=1, Intermediate=1.5, Advanced=2; score denominator follows the confirmed incomplete-attempt policy (still an owner decision); evidence rubric dimensions 0–4 and aggregate 0–100; portfolio URLs HTTP(S); edits/deletes must be owner-scoped and recalculate projection; editing verified evidence clears its self-verification timestamp until the owner verifies it again.
- **Authentication and authorization:** Assessment catalog may be public; attempts/results/evidence require learner authentication and owner checks; question-bank writes require admin; no reviewer role in v1.
- **Frontend responsibilities:** Quiz start/resume/submit, answer secrecy, per-skill result/confidence, unknown state, evidence management and explicit learner-self-verified label; confirmation before deleting evidence.
- **Dependencies:** Catalog skills and assessments; Account owns private records. Owner must confirm the incomplete-attempt submit policy before this feature slice. Recommendations consumes UserSkillLevel and evidence summary.
- **Testing requirements:** Answer-key secrecy; the owner-confirmed incomplete/skipped-answer policy; difficulty denominator; immutable/idempotent submit; evidence owner isolation and recalculation; self-verification does not change score; partial/unknown skill profile.

#### Feature 5 — Hybrid recommendation engine

- **Purpose:** Select relevant free resources for learner skill gaps using explicit rules and resource content metadata, without ML or paid APIs.
- **Business logic:** Rule-based candidate selection uses chosen Track, unmet target/prerequisite closure, published status, free-access verification, and ResourceSkill mapping. Content-based ranking uses relevance, level fit, language, and effort. Per-skill score: `100 × (0.45R + 0.25L + 0.15G + 0.15T)`. Return grouped per-skill results; no cross-skill aggregate score. Goal note is excluded.
- **Database entities and relationships:** Reads Track/TrackSkill, SkillPrerequisite, UserSkillLevel/SkillEvidence, UserPreference, LearningResource/ResourceSkill, and free-access verification fields. Writes no score state except versioned Roadmap snapshots when called by roadmap generation.
- **Backend API endpoints:** Authenticated `GET /recommendations/resources?trackId=&skillId?&limit?`; called internally by Roadmap service with plain DTOs, not through HTTP.
- **Validation rules:** Published track/skill, bounded limit, requested skill belongs to selected track or required prerequisite closure, only verified free resources eligible; component values remain 0–1; stable tie order; no match returns an explained empty result.
- **Authentication and authorization:** Authenticated learner; userId derived from principal; never accept another user's profile/evidence IDs.
- **Frontend responsibilities:** Show per-skill ranking, score components/reasons/warnings, free-access verification date, no-match/low-confidence states; do not imply the goal note changes ranking.
- **Dependencies:** Catalog, free resource catalog, Account preferences, Assessment/Skill profile. Roadmap consumes recommendation output.
- **Testing requirements:** Unit fixtures for each component and rule; paid/unverified resource excluded; skill independence; deterministic ordering; no-resource and missing-metadata behavior; goal note does not affect output; HTTP auth/ownership tests.

#### Feature 6 — Roadmaps and learning progress

- **Purpose:** Generate immutable, dependency-ordered plans and let learners record activity without losing work on regeneration.
- **Business logic:** Compare profile to track targets, add unsatisfied prerequisite closure, topologically group skills into phases, attach per-skill free resources, snapshot inputs/algorithm, serialize new versions, supersede prior active version, preserve global skill activity. Mastery and activity display separately; activity alone does not satisfy prerequisites.
- **Database entities and relationships:** User owns Roadmap versions; Roadmap has ordered RoadmapPhases; phases group RoadmapSkills with target/objective snapshots; RoadmapSkill M:N LearningResource through RoadmapSkillResource; UserSkillProgress is keyed User+canonical Skill.
- **Backend API endpoints:** `POST /roadmaps`, `GET /roadmaps/current`, `GET /roadmaps/:id`, `POST /roadmaps/:id/regenerate`, `PUT /users/me/skills/:skillId/progress`, `GET /users/me/progress`.
- **Validation rules:** Owner and published track; valid acyclic graph; target/effort snapshot; estimates nullable and unknown remains unavailable; progress 0–100 with consistent status/timestamps; current returns active, otherwise latest completed for track; each accepted generation request creates one version, concurrent same-track generation returns 409, and the UI prevents duplicate in-flight submits.
- **Authentication and authorization:** Authenticated learner and strict roadmap/progress ownership; no client-supplied userId.
- **Frontend responsibilities:** Phase/dependency view, separate activity from proficiency, phase/resource links, update progress, active/completed history, regenerate confirmation and preserved work; accessible mobile layout.
- **Dependencies:** Catalog, Account, Assessment/Skill profile, free resource catalog, Recommendation engine.
- **Testing requirements:** DAG order/cycle rejection; null estimate display; one-active-version rule; current completed fallback; concurrent regeneration; ownership; progress preservation; activity does not count as mastery.

#### Feature 7 — Admin curation and coverage

- **Purpose:** Let trusted admins maintain published catalog quality without duplicating domain rules.
- **Business logic:** Admin pages and `/admin` endpoints call the same Catalog, Resource, and Assessment module services used by public reads; coverage reports missing mappings, required metadata, and free-access verification. Admin is an authorization role and UI grouping, not a separate domain data owner.
- **Database entities and relationships:** Uses Track, Skill, TrackSkill, SkillPrerequisite, Assessment, Question/QuestionOption, LearningResource, ResourceSkill; created_by/updated_by/free_access_verified_by reference User.
- **Backend API endpoints:** Domain-owned admin endpoints documented under Catalog, Resource, and Assessment; `GET /admin/catalog/coverage` aggregates read-only completeness counts.
- **Validation rules:** Server-side admin role check; all domain validations remain in owning module; draft/published transition rules; audit creator/updater/verifier and timestamps.
- **Authentication and authorization:** Admin only; registration cannot grant admin; controlled seed/operations bootstrap; audit mutations.
- **Frontend responsibilities:** Admin dashboard/coverage, track/skill/graph editor, assessment/question editor, free-resource verification/editor, clear validation and publish blockers.
- **Dependencies:** Account role setup and the data-owning Catalog, Resource, and Assessment modules; it does not block learner-facing public catalog work.
- **Testing requirements:** RBAC denial for learners; controlled admin bootstrap; audit metadata; publication constraints; coverage counts match underlying catalog state; keyboard-accessible admin forms.

#### Feature dependency order

`0. Project setup and Prisma/Node compatibility smoke check → 1. Basic account and public app shell → 2. Track/skill catalog → 3. Free resource catalog → 4. Assessment/profile/evidence → 5. Hybrid recommendations → 6. Roadmap/progress → 7. Hardening and release.` Admin edit surfaces ship with the owning Catalog, Resource, and Assessment slices. Each slice is complete only when its migration/schema, validation, service/API contract, UI states, authorization, automated checks, and acceptance notes are reviewed together. No later slice may bypass an earlier feature's public contract; fixture-backed work can proceed in parallel where it does not depend on persistence.

### Data flow and auth

React calls JSON REST under /api/v1 over HTTPS. Keep short-lived access JWT in memory and send Authorization Bearer header. Use high-entropy opaque refresh token in HttpOnly/Secure/SameSite cookie; store only its hash. Express applies body limit/request ID, Zod validation, auth, ownership/role checks, then service. Prisma accesses DB; transactions cover assessment submit, graph edit, roadmap activation. Return explicit DTOs only; never raw ORM records/password hash/answer key/refresh hash. Invalidate TanStack Query keys after writes. External links open safely; no scraping/proxy/embed/hosting.

Basic account scope is email/password registration, login/logout/refresh, and self profile/preferences. No email verification, password reset, social sign-in, MFA, notifications, payments, or subscription routes are included. Register normalizes email, bcrypt-hashes password, grants learner only. Login returns a ~15-minute access JWT and refresh cookie. Refresh validates origin and a required custom CSRF header/session hash, rotates token; token reuse revokes family. Logout revokes session. Validate JWT signature/issuer/audience/expiry/subject. CORS uses an explicit allowlist. Authenticated JSON writes use bearer tokens; cookie-authenticated endpoints enforce SameSite, Origin and CSRF header. The remaining access token can remain valid up to its 15-minute expiry after logout.

## 4. Database Design

### Conventions/enums

PostgreSQL UUID PKs; UTC timestamptz; Prisma PascalCase mapped to snake_case. NN non-null; ? nullable; PK/FK/UQ/IX denote constraints/indexes. Restrict deletion for catalog/history; cascade only private child data under approved retention policy.

Enums: Role learner/admin; proficiency beginner/intermediate/advanced; resource type course/video/book/documentation/article; content draft/published/archived; difficulty beginner/intermediate/advanced; attempt in_progress/submitted/expired; evidence self_assessment/quiz/practical_project; progress not_started/in_progress/completed; roadmap active/superseded/completed/archived. There is no resource-cost or learner-budget enum: published resources must pass free-access verification. No skill evidence is null/Unknown, not a measured band.

### Complete table specification

| Table | Columns, relationships, constraints, indexes |
|---|---|
| Role | id UUID PK; code varchar(32) NN UQ; name varchar(80) NN; created_at NN. Seed learner/admin. |
| User | id UUID PK; email varchar(254) NN UQ, normalized lowercase; display_name varchar(120) NN; password_hash varchar(255) NN; status active/disabled NN; created_at/updated_at NN; last_login_at ?. Never return password hash. |
| UserRole | user_id UUID PK/FK User; role_id UUID PK/FK Role; assigned_at NN; assigned_by UUID ? FK User. Composite PK; IX(role_id,user_id). |
| AuthSession | id UUID PK; user_id UUID NN FK User; refresh_token_hash char(64) NN UQ; family_id UUID NN; expires_at NN; revoked_at ?; created_at/last_used_at NN. IX(user_id,revoked_at), IX(family_id). Hash only. |
| Track | id UUID PK; slug varchar(120) NN UQ; title varchar(160) NN; description text NN; status ContentStatus NN; created_at/updated_at NN; created_by UUID ? FK User. IX(status,title). |
| Skill | id UUID PK; slug varchar(120) NN UQ; name varchar(160) NN; description text NN; estimated_hours numeric(6,2) ? CHECK >0; status ContentStatus NN; created_at/updated_at NN; created_by UUID ? FK User. IX(status,name). Reusable across tracks. |
| TrackSkill | track_id UUID PK/FK Track; skill_id UUID PK/FK Skill; position int NN CHECK >0; is_core bool NN; target_proficiency enum NN; estimated_hours numeric(6,2) ? CHECK >0; learning_objective text NN. UQ(track_id,position); IX(skill_id,track_id). |
| SkillPrerequisite | skill_id UUID PK/FK Skill (dependent); prerequisite_skill_id UUID PK/FK Skill; created_at NN; created_by UUID ? FK User. Composite PK; CHECK IDs differ; IX(prerequisite_skill_id,skill_id). Service prevents cycles transactionally. |
| Assessment | id UUID PK; track_id UUID ? FK Track; slug varchar(120) NN UQ; title varchar(160) NN; description text ?; status ContentStatus NN; created_at/updated_at NN; created_by UUID ? FK User. IX(track_id,status). Nullable track supports reusable diagnostics. |
| Question | id UUID PK; skill_id UUID NN FK Skill; prompt text NN; difficulty enum NN; explanation text ?; status ContentStatus NN; created_at/updated_at NN; created_by UUID ? FK User. IX(skill_id,difficulty,status). Multiple-choice v1. |
| AssessmentQuestion | assessment_id UUID PK/FK Assessment; question_id UUID PK/FK Question; position int NN CHECK >0. Difficulty determines scoring weight. UQ(assessment_id,position); IX(question_id,assessment_id). |
| QuestionOption | id UUID PK; question_id UUID NN FK Question; position int NN CHECK >0; option_text text NN; is_correct bool NN; created_at NN. UQ(question_id,position); IX(question_id). Exactly one correct before publish; never expose before submit. |
| AssessmentAttempt | id UUID PK; assessment_id UUID NN FK Assessment; user_id UUID NN FK User; status enum NN; started_at NN; submitted_at ?; total_score/max_score numeric(5,2) ?; algorithm_version varchar(32) ?. IX(user_id,assessment_id,submitted_at DESC), IX(status,started_at). |
| UserAnswer | attempt_id UUID PK/FK AssessmentAttempt; question_id UUID PK/FK Question; selected_option_id UUID NN FK QuestionOption; is_correct_snapshot bool ?; answered_at NN. Composite PK; verify selected option belongs to question. Snapshot correctness for answered rows on submit. Unanswered required questions have no row and score zero. |
| SkillEvidence | id UUID PK; user_id UUID NN FK User; skill_id UUID NN FK Skill; evidence_type enum NN; assessment_attempt_id UUID ? FK AssessmentAttempt; score numeric(5,2) NN CHECK 0..100; evidence_payload jsonb ?; self_verified bool NN DEFAULT false; self_verified_at ?; created_at/updated_at NN. IX(user_id,skill_id,evidence_type,created_at DESC). Owner may edit/delete own evidence; self-verification is not independent validation. Validate payload; no secrets. |
| UserSkillLevel | user_id UUID PK/FK User; skill_id UUID PK/FK Skill; score numeric(5,2) ? CHECK 0..100; level enum ?; confidence numeric(4,3) NN CHECK 0..1; evidence_summary jsonb NN; assessed_at ?; algorithm_version varchar(32) NN; updated_at NN. IX(skill_id,level), IX(user_id,level). Current projection; history separate. |
| LearningResource | id UUID PK; title varchar(240) NN; description text NN; external_url text NN; resource_type enum NN; difficulty enum ?; estimated_minutes int ? CHECK >0; language_tag varchar(16) ?; free_access_verified_at ?; free_access_verified_by UUID ? FK User; free_access_evidence_url text ?; access_notes text ?; status ContentStatus NN; last_reviewed_at ?; created_at/updated_at NN; created_by/updated_by UUID ? FK User. IX(status,resource_type), IX(status,difficulty). Publication requires verifier, timestamp, and evidence URL; if payment becomes required, unpublish. HTTP(S) only, no URL fetching. No price amount/cost category is stored. |
| ResourceSkill | resource_id UUID PK/FK LearningResource; skill_id UUID PK/FK Skill; relevance numeric(4,3) NN CHECK 0..1; created_at NN. Composite PK; IX(skill_id,relevance DESC,resource_id). Admin-curated. |
| UserPreference | user_id UUID PK/FK User; selected_track_id UUID ? FK Track; goal_note varchar(500) ?; weekly_learning_hours numeric(4,1) ? CHECK 0.5..80; preferred_language_tag varchar(16) ?; updated_at NN. One row/user; profile may be incomplete. Goal note is descriptive only and does not affect the algorithm. |
| Roadmap | id UUID PK; user_id UUID NN FK User; track_id UUID NN FK Track; version int NN CHECK >0; status enum NN; generated_at NN; algorithm_version varchar(32) NN; input_snapshot jsonb NN; summary text ?. UQ(user_id,track_id,version); IX(user_id,status,generated_at DESC). Partial unique for one active roadmap/user/track via reviewed migration, or serialized service enforcement if selected Prisma cannot express it. |
| RoadmapPhase | id UUID PK; roadmap_id UUID NN FK Roadmap; position int NN CHECK >0; title varchar(160) NN; objective text NN; estimated_hours numeric(6,2) ? CHECK >=0; created_at NN. UQ(roadmap_id,position), UQ(id,roadmap_id) for composite child relation. Completion derived. |
| RoadmapSkill | id UUID PK; roadmap_id UUID NN; phase_id UUID NN; skill_id UUID NN FK Skill; position int NN CHECK >0; target_proficiency enum NN; learning_objective text NN; estimated_hours numeric(6,2) ? CHECK >=0; created_at NN. Composite FK(phase_id,roadmap_id)→RoadmapPhase(id,roadmap_id); FK roadmap_id→Roadmap; UQ(roadmap_id,skill_id), UQ(phase_id,position); IX(skill_id,roadmap_id). Target/objective are snapshots. |
| RoadmapSkillResource | roadmap_skill_id UUID PK/FK RoadmapSkill; resource_id UUID PK/FK LearningResource; position int NN CHECK >0; match_score numeric(5,2) NN CHECK 0..100; score_explanation jsonb NN. Composite PK; UQ(roadmap_skill_id,position); IX(resource_id,roadmap_skill_id). |
| UserSkillProgress | user_id UUID PK/FK User; skill_id UUID PK/FK Skill; status enum NN DEFAULT not_started; progress_percent int NN DEFAULT 0 CHECK 0..100; started_at ?; completed_at ?; updated_at NN. Composite PK; IX(user_id,status,updated_at DESC). Completion is not automatically proficiency. |

### Relationships and constraints

- User↔Role M:N through UserRole. Track↔Skill M:N through TrackSkill, which stores order/core/target/effort/objective. Skill prerequisite is directed self-M:N.
- Assessment↔Question M:N via AssessmentQuestion; each Question maps to one Skill and owns options. Attempt belongs to User and Assessment; UserAnswer snapshots choices/scoring; SkillEvidence stores sources; UserSkillLevel is current projection.
- LearningResource↔Skill M:N via ResourceSkill. UserPreference is 1:1. User owns versioned roadmaps with phases/skills/resources. Progress is keyed by user+canonical skill independently of roadmap and is a shared learning-activity status, not proof of target proficiency. Skill definitions are reusable canonical outcomes across tracks; track objectives contextualize them. Only UserSkillLevel evidence can satisfy a proficiency target or prerequisite.
- Normalize email and enforce unique slugs/junctions/positions. Archive catalog/history instead of deleting.
- Bound scores/relevance/progress/hours/duration. Validate answer option belongs to question; roadmap skill phase belongs to same roadmap. Exactly one correct option before publish.
- Cycle check is transactional service logic, not a trigger. Assessment submit is idempotent transaction. Roadmap generation/activation is transactional and serialized per user/track.
- Index FKs used for joins/filters, assessment history by user/date, resource type/status and difficulty/status, roadmap history. Avoid status-only indexes.
- Published LearningResource records must have free_access_verified_at and free_access_verified_by. Changing its URL or relevant access metadata clears the verification and returns it to draft until a learner-free access check is recorded. Never publish paid or paywalled resources.
- Define account deletion/anonymization/history retention before production.

### Prisma recommendation

Start with one prisma/schema.prisma grouped by domain comments, camelCase models mapped to snake_case. Define relations/enums/compound keys/unique/index. Pin stable Prisma ORM 7 and PostgreSQL 18. Configure the current `prisma-client` generator with explicit output, `moduleFormat = "cjs"`, `generatedFileExtension = "cts"`, and `importFileExtension = "cts"`; connect through the PostgreSQL driver adapter. Run authored backend files as JavaScript/CommonJS on Node.js 24.12 or newer. Node's built-in TypeScript type stripping is stable from 24.12 and can load erasable generated `.cts`; Phase 0 must prove the generated client contains only supported erasable syntax and that the adapter/migration commands work. Do not use deprecated `prisma-client-js` or Prisma 8 RC. Use reviewed SQL migration for non-expressible constraints (partial unique active roadmap and exactly-one-correct-option if necessary). Avoid multi-file schema/repository wrappers initially. No migrations were made.

### Complete ERD

```mermaid
erDiagram
  USER ||--o{ USER_ROLE : has
  ROLE ||--o{ USER_ROLE : assigned
  USER ||--o{ AUTH_SESSION : owns
  USER ||--o| USER_PREFERENCE : configures
  USER ||--o{ ASSESSMENT_ATTEMPT : takes
  ASSESSMENT ||--o{ ASSESSMENT_ATTEMPT : used_by
  ASSESSMENT ||--o{ ASSESSMENT_QUESTION : includes
  QUESTION ||--o{ ASSESSMENT_QUESTION : appears_in
  SKILL ||--o{ QUESTION : assesses
  QUESTION ||--|{ QUESTION_OPTION : offers
  ASSESSMENT_ATTEMPT ||--o{ USER_ANSWER : records
  QUESTION ||--o{ USER_ANSWER : answered
  QUESTION_OPTION ||--o{ USER_ANSWER : selected_in
  USER ||--o{ SKILL_EVIDENCE : provides
  SKILL ||--o{ SKILL_EVIDENCE : measures
  ASSESSMENT_ATTEMPT ||--o{ SKILL_EVIDENCE : produces
  USER ||--o{ USER_SKILL_LEVEL : has
  SKILL ||--o{ USER_SKILL_LEVEL : summarizes
  TRACK ||--o{ TRACK_SKILL : contains
  SKILL ||--o{ TRACK_SKILL : belongs_to
  SKILL ||--o{ SKILL_PREREQUISITE : depends_on
  TRACK ||--o{ ASSESSMENT : may_offer
  LEARNING_RESOURCE ||--o{ RESOURCE_SKILL : mapped_to
  SKILL ||--o{ RESOURCE_SKILL : supports
  USER ||--o{ ROADMAP : owns
  TRACK ||--o{ ROADMAP : targets
  ROADMAP ||--|{ ROADMAP_PHASE : contains
  ROADMAP_PHASE ||--|{ ROADMAP_SKILL : groups
  SKILL ||--o{ ROADMAP_SKILL : targets
  ROADMAP_SKILL ||--o{ ROADMAP_SKILL_RESOURCE : recommends
  LEARNING_RESOURCE ||--o{ ROADMAP_SKILL_RESOURCE : selected
  USER ||--o{ USER_SKILL_PROGRESS : tracks
  SKILL ||--o{ USER_SKILL_PROGRESS : progresses
  USER {
    uuid id PK
    string email UK
    string display_name
    string password_hash
    string status
  }
  ROLE {
    uuid id PK
    string code UK
    string name
  }
  TRACK {
    uuid id PK
    string slug UK
    string title
    string status
  }
  SKILL {
    uuid id PK
    string slug UK
    string name
    string status
  }
  ROADMAP {
    uuid id PK
    uuid user_id FK
    uuid track_id FK
    int version
    string status
  }
  USER_SKILL_PROGRESS {
    uuid user_id PK,FK
    uuid skill_id PK,FK
    string status
    int progress_percent
  }
  LEARNING_RESOURCE {
    uuid id PK
    string title
    string external_url
    datetime free_access_verified_at
    uuid free_access_verified_by
    string status
  }
```

## 5. Recommendation Engine

### Workflow

Hybrid means rule-based eligibility and prerequisite handling plus content-based resource matching. No ML, LLM, Python service, paid API/service, or paid infrastructure dependency. Keep weights, thresholds, and algorithmVersion in versioned config. Use per-skill data, deterministic calculations, and explanations.

```mermaid
flowchart TD
  Input[Track, preferences, evidence, progress] --> Profile[Per-skill profile with unknown and confidence]
  Profile --> Graph[Prerequisite closure and DAG validation]
  Graph --> Gap[Compare current skills with targets]
  Gap --> Order[Topological order of unmet skills]
  Order --> Filter[Filter published eligible resources]
  Filter --> Score[Score relevance, level, language and effort]
  Score --> Rank[Stable ranking and selection]
  Rank --> Roadmap[Phases, objectives, estimates and explanations]
  Roadmap --> Save[Persist version; preserve progress]
```

### Skill profile, gaps and prerequisite handling

Current skill score is 0–100, with band, evidence summary and confidence. Unknown remains null/Unknown; for provisional planning only, use zero and request assessment, never claim it was measured Beginner. TrackSkill has target and core flag. Let targetFloor(s) be configured minimum score for target:

- scoreGap(s)=max(0,targetFloor(s)-currentScore(s))/100; if unknown, targetFloor(s)/100 provisionally.
- importance(s)=1.25 when core, else 1.0.
- gapWeight(s)=scoreGap(s)×importance(s).

A skill at/above target is omitted unless learner requests revision. SQL score never changes Docker score.

Prerequisite is satisfied only when UserSkillLevel evidence reaches the prerequisite's configured target floor. UserSkillProgress is a global activity status for a canonical reusable skill; it does not satisfy prerequisite proficiency by itself. Tracks may contextualize the same canonical skill but may not redefine its core learning outcome. Unknown/below prerequisites enter transitive closure as foundation items unless learner opts out. Self-only assertion is labeled. Completion is not automatically proficiency. Missing/archived prerequisite blocks affected catalog publication.

### Resource filters and matching score

Rule-based eligibility requires a published resource with valid HTTP(S) URL, current free-access verification, an active skill mapping, and a mapping to an unmet target or required foundation skill. If payment becomes required for relevant learning content, the resource is immediately unpublished and is not recommended. The product has no price filter, price label, paid tier, or paid resource category. Resource type is unrestricted by default; language and effort are soft content-matching preferences. No mapping means no recommendation.

Recommendations are calculated independently for each skill. If `skillId` is omitted, return grouped per-skill results; do not create a cross-skill score. This makes each returned score and explanation traceable to one ResourceSkill mapping and avoids ambiguous aggregation or deduplication.

Configurable 100-point score:

Score(r) = 100 × (0.45R + 0.25L + 0.15G + 0.15T)

All components are 0–1:
- R skill relevance: the selected resource's ResourceSkill.relevance for the requested unmet skill. Prerequisite-only foundation skills use the same curated relevance value; they are included only when the prerequisite closure requires them.
- L level fit: nextBand=min(targetBand,currentBand+1); unknown starts provisionally Beginner. Map levels 1/2/3; fit=max(0,1-abs(resourceBand-nextBand)/2). Missing difficulty=.5 and warning.
- G language: exact preference=1, known mismatch=0, missing user/resource language=.5.
- T effort: min(1, allocated hours for covered skills / resource estimated hours). Missing duration/allocation=.5 and warning. Weekly hours affect calendar estimate, not intrinsic suitability.
- Free access is an eligibility rule, not a score component. Free-access verification is admin-owned catalog metadata; it is not an additional learner preference.

Relevance/level get 70% because an item must fit gap and learning stage; language/effort get 30%. Weights are initial hypotheses, not empirically optimal; pilot with subject reviewers/learners.

Sort score descending, then free-access verification/review date descending, then stable resource ID. Return top 3 per skill by default, cap client limit. The same resource may appear for different skills with its per-skill score; roadmap links remain attached to the matching RoadmapSkill. Fewer is acceptable. No match returns no_resources and a curation gap. Return components/reasons/warnings. Identical inputs/config produce identical results.

### Missing data

No assessment: unknown + provisional roadmap/assessment prompt. Partial assessment: score only evidenced skills. Incomplete profile: language neutral; ask weekly hours before forecast. The goal note is stored/displayed but never affects recommendations. Mastered skill omitted unless refresh. Missing difficulty/duration/language gets neutral fallback and warning. Missing title/URL/type/status/mapping/free-access verification blocks publication. No matching resource returns no-match without external fallback. Invalid empty track/DAG blocks publish/generation. Low confidence appears provisional with diagnostic option.

## 6. Assessment and Skill Evaluation

### Evidence formulas

- Quiz (weight 0.60): per-skill weighted score. Difficulty weights Beginner=1, Intermediate=1.5, Advanced=2. QuizScore=100×sum(weight×correct)/sum(weight×answered questions). At least 3 skill questions for reliable band; smaller samples provisional. The initial schema's AssessmentQuestion.points and UserAnswer.awarded_points are unused by this formula and are removed. The incomplete-attempt submit policy (block submit until complete vs score skipped questions) remains an owner decision; do not implement quiz submission until confirmed.
- Practical project (weight 0.25): learner manages and self-reports project evidence using four 0–4 rubric dimensions: applied skill, independence, nontrivial problem, explains result. ProjectScore=100×earned/16. The learner may self-verify the evidence record, but that flag does not change score or confidence and is not independent review.
- Self-rating (weight 0.15): per skill, Beginner/Intermediate/Advanced maps to 25/60/90 and optional confidence.

For each source use latest usable evidence: latest submitted quiz with adequate skill sample, latest learner-managed practical evidence, latest self-rating. CurrentScore(s)=sum(weight×sourceScore)/sum(weights present). Omit missing sources and renormalize. No evidence = null/Unknown. Store source IDs/types/timestamps/weights/version. Evidence remains editable/deletable by its owner; edits recalculate the current projection. Self-verification is shown as learner-asserted provenance, never as an externally verified credential.

Confidence is coverage, not probability: sum configured weights for present types, multiplied by min(1, quiz answered count/5) when quiz is present. Labels low <0.40, medium 0.40–0.74, high >=0.75. Self-only is low. Display score, band, evidence, sample count and confidence. Keep thresholds/weights in versioned backend config. Calibrate against reviewer-labeled fixtures and pilot; never auto-tune from production behavior.

### Assessment workflow

```mermaid
sequenceDiagram
  actor Learner
  participant UI as React assessment
  participant API as Express assessment service
  participant DB as PostgreSQL
  Learner->>UI: Choose track and assessment
  UI->>API: Get published assessment
  API->>DB: Read questions and options
  API-->>UI: Attempt-ready DTO without keys
  Learner->>UI: Answer questions
  UI->>API: Create attempt and save answers
  API->>DB: Persist in-progress attempt
  Learner->>UI: Submit attempt
  UI->>API: Submit
  API->>DB: Score and snapshot answers transactionally
  API->>API: Write evidence and recalculate skill levels
  API-->>UI: Per-skill score, band, confidence and gaps
```

Learner can resume in-progress attempt. Never send correct flag/explanation before submit. Submitted attempt is immutable; retake creates new attempt. Fixed curated question sets suffice; adaptive testing is unnecessary.

## 7. Skill Dependency System

Store edge (skill_id, prerequisite_skill_id), interpreted prerequisite→dependent. Example: JavaScript Fundamentals → Node.js → Express.js → REST APIs → Backend Project.

When adding p→s, reject self-edge and check if path exists s→p; if yes, new edge closes cycle. Check+insert transactionally/serialize graph edits. Composite key rejects duplicates. Validate active referenced skills before publish.

Kahn topological sort over unmet targets plus unsatisfied prerequisite closure:
1. Compute in-degree for included prerequisite edges.
2. Queue zero-in-degree nodes deterministically (track position, then skill slug).
3. Emit first; decrement dependent degrees; enqueue newly ready nodes.
4. If emitted count differs from included nodes, reject with graph-integrity error.
5. Group by longest prerequisite depth; parallel skills share phase; prerequisites precede dependents.

Complexity O(V+E) for included graph. Load graph once, not one ORM query per skill. Already mastered/completed prerequisites are omitted.

## 8. Personalized Roadmap

```mermaid
flowchart TD
  Start[Generate or regenerate] --> Validate[Validate owner, track, preferences]
  Validate --> Profile[Read levels, evidence, progress]
  Profile --> Targets[Find unmet track targets]
  Targets --> Closure[Add unmet prerequisite closure]
  Closure --> DAG[Validate and topologically order]
  DAG --> Phase[Group by dependency depth]
  Phase --> Resource[Filter and score resources]
  Resource --> Snapshot[Create versioned snapshot]
  Snapshot --> Preserve[Reuse global UserSkillProgress]
  Preserve --> Activate[Supersede old and activate new]
  Activate --> Return[Return phases, objectives, resources, status]
```

Read targets, levels/evidence, progress, graph and resources in bounded queries. Exclude mastered skills; add unmet prerequisite closure including outside-track foundations. Order/group by depth, attach objective/prereqs/resources. No resource match keeps skill with catalog warning. Estimate from TrackSkill hours, fallback Skill estimate; missing estimate shown unavailable. Expected weeks=total hours/weekly hours; no guaranteed finish date.

Create next version in one transaction, supersede previous active roadmap for user/track, activate new. Store profile/config snapshot. Progress remains keyed user/skill and is never reset. Progress is a global activity signal for the canonical skill; target mastery and prerequisite satisfaction derive only from per-skill evidence. Roadmap UI presents activity and mastery separately. If no roadmap is active, `GET /roadmaps/current` returns the latest completed roadmap for the selected track, or 404 when no version exists. Phase completion is derived from the associated skill activity statuses. Preserve old versions. Serialize concurrent regeneration.

## 9. Learning Resource Management

Admin lifecycle: draft → validate metadata/mappings → verify relevant learning content is free → publish → periodically review → update/archive. Store creator/updater/last-reviewed and free-access verifier/date. Curate manually; no scraping, payment APIs, paid catalog APIs, billing, subscriptions, payment gateway, or hosted content.

Publication requires title, description, HTTP(S) URL, type, verified free access with evidence URL, active status, and a skill mapping/relevance. Relevant learning content must be usable without payment; a resource that requires payment is excluded and unpublished. A free account signup may be required. A temporary trial does not qualify if access later requires payment; a paid certificate does not disqualify learning content that is itself fully free. Admin screen flags missing verification and stale review. Public filters are track/skill/type/difficulty/language only; no cost filter or pricing label is exposed. Label external; open safely. If a resource URL or access conditions change, clear its free-access verification before republishing.


## 10. REST API Design

### Conventions
Base path /api/v1; JSON; UUID path IDs; UTC timestamps; explicit DTOs. List shape: object with data array, page, pageSize, total. Error shape: object with error code, safe message, optional field errors, and requestId. Statuses: 400 malformed, 401 unauthenticated, 403 forbidden, 404 absent/unowned, 409 conflict, 422 semantic validation, 429 rate limit, 500 safe generic. Zod validates params/query/body. Page default 20/max 100. User-owned endpoints derive owner from principal. Never expose answer keys in question DTOs. No billing, payment, subscription, plan-tier, or monetization endpoints exist.

Operational endpoints: `GET /health/live` reports process liveness; `GET /health/ready` reports readiness with a generic response (including database connectivity) and no secrets. Both are limited to operational use. Public catalog lists sort by title ascending with ID tie-break; recommendations sort by score descending, free-access check date descending, then resource ID. Paginated totals apply after filters. Every accepted `POST /roadmaps` or `POST /roadmaps/:id/regenerate` intentionally creates one new version; concurrent generation for the same user/track is serialized and returns 409 while in progress. The client disables duplicate submission while pending.

### Authentication and users

| Method/path | Access | Request → response | Errors |
|---|---|---|---|
| POST /auth/register | Public, rate-limited | email,password,displayName → 201 safe user + accessToken and refresh cookie | 400/422; 409 generic duplicate; 429 |
| POST /auth/login | Public, rate-limited | email,password → safe user + accessToken and cookie | 401 generic credentials; 429 |
| POST /auth/refresh | Refresh cookie + Origin check | empty → new access token and rotated cookie | 401 expired/revoked/reused |
| POST /auth/logout | Authenticated | empty → ok; revoke session and clear cookie | 401 |
| GET /users/me | Authenticated | — → safe profile, roles, preferences | 401 |
| PATCH /users/me | Authenticated | displayName? → updated profile | 401/422 |
| PATCH /users/me/preferences | Authenticated | selectedTrackId?, goalNote?, weeklyHours?, language? → preferences | 404 track/422 |

### Catalog

| Method/path | Access | Request/query → response | Errors |
|---|---|---|---|
| GET /tracks | Public | q,page,pageSize → paged published summaries | 400 |
| GET /tracks/:trackId | Public | — → ordered skills, targets, prerequisites | 404 |
| GET /skills/:skillId | Public | — → skill and prerequisites | 404 |
| GET /tracks/:trackId/assessments | Public | — → published assessment summaries | 404 |
| GET /resources | Public | trackId?,skillId?,type?,difficulty?,language?,q?,page? → paged summaries of published free-access-verified resources | 400 |
| GET /resources/:resourceId | Public | — → detail, mappings, external URL | 404 |

### Assessment and evidence

| Method/path | Access | Request → response | Errors |
|---|---|---|---|
| POST /assessment-attempts | Learner | assessmentId → 201 attempt/questions without keys | 404 unavailable; 409 policy; 422 |
| GET /assessment-attempts/:id | Owner | — → attempt state and question DTOs | 404 absent/unowned |
| PUT /assessment-attempts/:id/answers/:questionId | Owner/in progress | selectedOptionId → saved | 404; 409 submitted; 422 option mismatch |
| POST /assessment-attempts/:id/submit | Owner | empty → per-skill result and summary | 404; repeat returns saved result; 422 according to the owner-confirmed incomplete-attempt policy |
| GET /assessment-attempts/:id/results | Owner | — → score/band/confidence/counts/actions | 404 |
| PUT /users/me/skills/:skillId/self-assessment | Learner | level, confidence? → updated profile | 404/422 |
| POST /users/me/skills/:skillId/evidence | Learner | projectTitle,summary,portfolioUrl?,rubric → self-reported evidence and aggregate | 404/422 |
| PATCH /users/me/skills/:skillId/evidence/:evidenceId | Owner | editable evidence fields and optional selfVerified flag → updated evidence and aggregate | 404 absent/unowned; 422 |
| DELETE /users/me/skills/:skillId/evidence/:evidenceId | Owner | — → 204; recalculate aggregate | 404 absent/unowned |
| PATCH /users/me/skills/:skillId/evidence/:evidenceId | Owner | editable evidence fields and optional selfVerified flag → updated evidence and aggregate | 404 absent/unowned; 422 |
| DELETE /users/me/skills/:skillId/evidence/:evidenceId | Owner | — → 204; recalculate aggregate | 404 absent/unowned |

### Recommendations, roadmaps, progress

| Method/path | Access | Request/query → response | Errors |
|---|---|---|---|
| GET /recommendations/resources | Authenticated | trackId,skillId?,limit? → ranked items, explanations, warnings | 404/422; 200 empty with no_resources |
| POST /roadmaps | Authenticated | trackId,allowProvisional? → 201 RoadmapDetail | 404; 409 invalid/cyclic catalog; 422 incomplete prefs |
| GET /roadmaps/current | Authenticated | trackId → active roadmap, otherwise latest completed roadmap | 404 no roadmap version |
| GET /roadmaps/:id | Owner | — → phases, prerequisites, resources, derived progress | 404 |
| POST /roadmaps/:id/regenerate | Owner | empty → new version, progress preserved | 404; 409 concurrent/graph; 422 |
| PUT /users/me/skills/:skillId/progress | Learner | status,progressPercent → progress | 404/422 inconsistent |
| GET /users/me/progress | Learner | trackId? → skill progress summary | 404 track |

### Admin

| Method/path | Access | Purpose/request → response | Errors |
|---|---|---|---|
| GET /admin/tracks | Admin | q?,status?,page? → paged track records including drafts | 403/400 |
| POST /admin/tracks | Admin | title,slug,description → 201 TrackDetail | 403/409 slug/422 |
| PATCH /admin/tracks/:trackId | Admin | changed track fields → TrackDetail | 403/404/409 slug/422 |
| POST /admin/tracks/:trackId/archive | Admin | empty → archived TrackDetail | 403/404/409 in-use |
| GET /admin/skills | Admin | q?,status?,page? → paged skill records including drafts | 403/400 |
| POST /admin/skills | Admin | name,slug,description,estimatedHours? → 201 SkillDetail | 403/409 slug/422 |
| PATCH /admin/skills/:skillId | Admin | changed fields → SkillDetail | 403/404/409 slug/422 |
| POST /admin/skills/:skillId/archive | Admin | empty → archived SkillDetail | 403/404/409 referenced |
| PUT /admin/tracks/:trackId/skills | Admin | ordered mapping position/core/target/hours/objective → TrackDetail | 403/404/409 duplicate/422 |
| POST /admin/skills/:skillId/prerequisites | Admin | prerequisiteSkillId → updated dependency list | 403/404/409 cycle/duplicate/422 |
| DELETE /admin/skills/:skillId/prerequisites/:prerequisiteSkillId | Admin | empty → updated dependency list | 403/404 |
| GET /admin/assessments | Admin | q?,status?,trackId?,page? → paged assessments including drafts | 403/400 |
| POST /admin/assessments | Admin | title,slug,trackId?,description? → 201 summary | 403/409 slug/422 |
| PATCH /admin/assessments/:assessmentId | Admin | changed assessment fields → summary | 403/404/409/422 |
| PUT /admin/assessments/:assessmentId/questions | Admin | ordered questionId list → updated assessment summary; question difficulty determines score weight | 403/404/409 duplicate/422 skill compatibility |
| POST /admin/assessments/:assessmentId/publish | Admin | empty → published summary | 403/404/409/422 question quality |
| GET /admin/questions | Admin | skillId?,difficulty?,status?,page? → paged questions including drafts | 403/400 |
| POST /admin/questions | Admin | skillId,prompt,difficulty,options,explanation? → 201 question DTO | 403/404/422 exactly one correct option |
| PATCH /admin/questions/:questionId | Admin | changed question/options → question DTO | 403/404/422 |
| POST /admin/questions/:questionId/archive | Admin | empty → archived question DTO | 403/404/409 in active assessment |
| GET /admin/resources | Admin | q?,skillId?,type?,status?,freeAccessVerified?,page? → paged resources including drafts | 403/400 |
| POST /admin/resources | Admin | resource metadata and skill mappings → 201 ResourceDetail in draft state | 403/409/422 metadata or URL |
| PATCH /admin/resources/:resourceId | Admin | changed fields/mappings → ResourceDetail; access changes clear free verification | 403/404/409/422 |
| POST /admin/resources/:resourceId/verify-free-access | Admin | evidenceUrl, accessNote? → record verifier and timestamp | 403/404/422 resource not accessible without payment |
| POST /admin/resources/:resourceId/publish | Admin | empty → published ResourceDetail | 403/404/409/422 metadata, mapping, or free-access check |
| POST /admin/resources/:resourceId/archive | Admin | empty → archived ResourceDetail | 403/404 |
| GET /admin/catalog/coverage | Admin | — → missing question/resource mappings and metadata | 403 |

Admin user promotion endpoint deferred; use controlled seed/operations bootstrap. Registration never accepts role.

## 11. Frontend Architecture & UI/UX

Pages:
- Public: landing, track catalog/detail, resource catalog/detail.
- Auth: register, login, expired session.
- Learner: dashboard, track setup, assessment start/take/results, skill gaps, roadmap/detail, progress, profile/preferences.
- Admin: dashboard/coverage, track editor, skill/prerequisite editor, assessment/question editor, resource editor.
- Basic account scope excludes password reset, email verification, social login, MFA, email/notifications, payment, and subscription flows.
- Goal is a plain learner note; UI labels it as informational and makes no personalization promise.
- Evidence owners can edit/delete personal records and mark them self-verified. The UI says "learner self-verified" and not independently reviewed.

### Folder structure

```text
frontend/src/
  app/             # router, layouts, providers, route guards
  api/              # fetch client, DTOs, error mapping
  components/       # accessible UI, layout, forms, feedback
  features/
    auth/ dashboard/ tracks/ assessments/ skill-profile/
    recommendations/ roadmaps/ progress/ resources/ admin/
  hooks/            # shared non-domain hooks
  styles/           # Tailwind entry and tokens
backend/
  prisma/           # schema, migrations, seed
  src/
    app.js server.js
    config/ middleware/ validators/ errors/ utils/
    modules/
      auth/ users/ tracks/ skills/ assessments/ resources/
      recommendations/ roadmaps/ progress/
  tests/
docs/
  api/ decisions/
```

Each backend feature module groups routes/controllers/services/validators and optional repository for complex query reuse. Admin routes live in the feature module that owns the edited records; the frontend may keep an admin page grouping. app.js configures Express; server.js owns startup/shutdown. Config handles environment/algorithm constants. Middleware handles auth/role/validation/request IDs/errors. Prisma migrations are reviewed. Keep frontend/backend separate; root workspace optional.

Reusable UI: navigation, page header, fields/buttons, validation summary, modal, alert/toast, loading/empty/error states, pagination/table, level/status badges, score explanation, progress indicator, resource card, prerequisite/phase view.

Use semantic labels, keyboard operation, visible focus, sufficient contrast, accessible result announcements; do not rely on color alone. Track pages explain targets/prereqs/effort. Assessment preserves progress and confirms submit. Results distinguish assessed/self-reported/unknown/completed/mastered. Roadmap uses mobile cards and desktop phase/dependency view. Graph editor must have textual controls, not drag-only. Avoid unnecessary animation.

## 12. Security and Validation

- bcrypt password hashes; tune cost on target hardware; reject overlong inputs safely at the documented 72-byte bcrypt limit; define common-password policy during implementation. Never silently truncate or log credentials.
- JWT from strong environment key, short lifetime; validate signature/algorithm/issuer/audience/subject/expiry; avoid sensitive long-lived claims.
- Refresh token random/opaque, hash stored, rotate/revoke/expire, detect reuse, clear at logout.
- Auth middleware verifies token/active user; default deny; separate admin role check; service enforces ownership.
- Rate limit credential and attempt-creation endpoints. Generic credential errors.
- Zod validates UUIDs, lengths, ranges, enums, URL schemes, pagination/cross-field rules; duplicate critical DB constraints.
- Prisma parameterized access; no concatenated user SQL. Reviewed static migration SQL only where needed.
- HTTPS, explicit CORS, secure headers, bounded JSON body, HttpOnly/Secure/SameSite cookie; no wildcard credentialed CORS. Cookie-authenticated state changes require Origin validation and a CSRF custom header/token; GET requests do not mutate state.
- Central error mapping hides stack/SQL; request IDs; redact tokens, credentials, answer keys and private project details.
- Validate environment at startup; DB/JWT/CORS secrets never committed; placeholder env example only.
- Admin bootstrap controlled; no role in registration; record admin catalog/role actions.
- No payment gateway, billing service, paid plan, subscription system, or monetization code/dependency.
- Only HTTP(S) resource URLs; never server-fetch provided links (SSRF).
- Least-privilege DB credentials, backups, isolated production secrets; no production data in fixtures.

## 13. Testing Strategy (planned; none run)

**Unit:** score components/free-access eligibility/fallback/tie order; evidence formula/renormalization/unknown/confidence; gaps/mastery; Kahn ordering/cycles/closure; roadmap grouping/nullable estimate/no-match/regeneration; Zod/error mapping; goal-note invariance; self-verification invariance.

**Integration/API (Jest/Supertest):** registration/login/refresh rotation/logout; learner ownership isolation; admin RBAC; answer-key secrecy; option-question relation; immutable/idempotent submit; recommendation explanation/no-match/incomplete profile; roadmap version/activation/progress preservation.

**Database:** unique email/slugs/junctions/positions; FK behavior; score/relevance/hour/progress bounds; correct-option and free-access verification before publish; selected option belongs to question; roadmap skill phase belongs to roadmap; one active roadmap; concurrent cycle rejection; evidence owner relationships and cascades/retention policy.

**Security:** invalid/expired token, disabled user, refresh reuse, cookie/CORS/Origin, admin 403, no secret/stack leakage, rate limit, oversized input, invalid URL.

**Recommendation fixtures:** Advanced SQL does not change Beginner Docker; mastered skill omitted and prerequisite precedes dependent; only published, current-free-verified resources are eligible; an access check failure prevents publish/recommendation; language/level match wins an otherwise equal comparison; missing optional data produces neutral score/warning, not NaN; no mapping gives explained empty result; same inputs/config give same per-skill order; weekly hours change forecast only; goal note does not affect output; evidence affects only its skill; regeneration preserves progress/history.

**Frontend components:** Jest with React Testing Library covers form validation, auth/profile states, assessment answer flow, evidence self-verification label, recommendation explanation, free-resource access date, roadmap activity/mastery distinction, loading/empty/error states, and keyboard-accessible admin forms. React Testing Library is a focused test utility justified by the explicit requirement to verify frontend features; it is not a runtime framework.

**Feature acceptance:** Each feature contract above has its own unit/integration/API/database/UI checks. A feature is complete only when its own acceptance cases pass and its API/DTO and UI behavior are reviewed together. Critical journeys receive a small manual end-to-end acceptance pass; no separate browser automation framework is required for v1.

Postman can support demo/manual review, not replace automated checks. No application tests were run for this plan.

## 14. Development Roadmap

All slices are future work and are implemented feature by feature. Each feature includes schema/migration, validation, business service, API/DTO, UI states, authorization, automated checks, and reviewed acceptance notes before it is marked complete. Do not build a broad backend layer first and defer the UI to a later phase.

### Slice 0 — Project setup and compatibility gate
- Objective: create the agreed JavaScript/CommonJS workspace and prove the runtime/database toolchain.
- Features: Node 24.12+, Express 5, PostgreSQL 18, Prisma ORM 7 current generator with CJS `.cts` output and PostgreSQL adapter; environment validation, lint/format, logging, CI, frontend shell.
- Dependencies: owner approval to proceed beyond documentation.
- Deliverables: README, environment example, workspace scripts, generator/configuration, reviewed schema plan.
- Testing: generated client loads under Node type stripping; adapter connects; Prisma CLI migration commands work; baseline API/config smoke checks.
- Definition of Done: authored backend remains JavaScript/CommonJS; if generated output needs non-erasable syntax or an unapproved compiler/language change, stop for owner decision.

### Slice 1 — Basic account and learner profile
- Objective: let a learner register, authenticate, and maintain basic preferences.
- Features: email/password, roles, refresh sessions, profile, weekly hours, preferred language, note-only goal.
- Dependencies: Slice 0.
- Testing: auth, validation, ownership, role escalation, token rotation/revocation, goal-note invariance.
- Definition of Done: learner-owned profile works end to end; no advanced account or payment flows.

### Slice 2 — Track, skill, and prerequisite catalog
- Objective: browse and curate canonical learning tracks and a valid skill DAG.
- Features: public catalog, admin track/skill CRUD, ordered targets, prerequisite editor.
- Dependencies: Slice 0; Slice 1 admin authorization for writes.
- Testing: public/draft visibility, constraints, cycles, concurrent graph edits, keyboard access.
- Definition of Done: learner can browse published tracks; admin can publish a valid acyclic catalog.

### Slice 3 — Free resource catalog
- Objective: publish only manually curated, skill-mapped resources whose relevant learning content is verified free.
- Features: resource metadata/mappings, explicit free-access check, public browse/search, admin verification and coverage.
- Dependencies: Slice 2 skills; Slice 1 admin authorization.
- Testing: URL/mapping validation, verification-required publish, stale/changed access invalidation, paid resource rejected, public draft exclusion.
- Definition of Done: all public resources pass free-access verification; no pricing tiers or price filters exist.

### Slice 4 — Assessment, profile, and self-managed evidence
- Objective: collect independent per-skill signals and let users manage their own practical evidence.
- Features: curated quizzes, attempts/answers, self-rating, practical project records, learner self-verification, per-skill result/confidence.
- Dependencies: Slice 2 skills and assessments; Slice 1 identity; owner decision on whether incomplete attempts may submit.
- Testing: score denominator and approved unanswered behavior, answer secrecy, retakes, owner CRUD, self-verification label, unknown/partial profile.
- Definition of Done: transparent per-skill results distinguish evidence type and self-asserted verification; submission policy is approved and covered by tests.

### Slice 5 — Hybrid recommendations
- Objective: return deterministic, explainable free resources for each skill gap.
- Features: rule-based eligibility/prerequisite closure plus content-based relevance, level, language, and effort ranking.
- Dependencies: Slices 2–4.
- Testing: formula fixtures, only free-verified resources, per-skill determinism, missing metadata/no-match, evidence and goal-note isolation.
- Definition of Done: same inputs/configuration return the same ranked explanations; no ML or paid service.

### Slice 6 — Roadmap and progress
- Objective: generate versioned dependency-ordered roadmaps and retain global canonical skill activity.
- Features: snapshots, phases, resources, effort estimates, activity updates, regeneration/history.
- Dependencies: Slices 2–5.
- Testing: order/cycle behavior, nullable estimate display, active/current version semantics, concurrency, ownership, progress preservation, activity does not equal mastery.
- Definition of Done: learner can follow and regenerate a roadmap without losing activity or confusing it with proficiency.

### Slice 7 — Hardening and release
- Objective: prepare a free-to-use pilot deployment.
- Features: security/accessibility review, logs, backup/restore, deployment configuration, admin bootstrap, privacy and retention policy.
- Dependencies: Slices 1–6 and owner approval for any production data-retention choices.
- Testing: full suite, dependency audit, migration and backup/restore rehearsal, security review, accessibility and smoke acceptance.
- Definition of Done: deployment uses no paid service dependency; secrets, origin policy, retention, and recovery are documented; known risks are resolved or accepted.

## 15. ADRs and Risks

### Architecture Decision Records

| ADR | Decision | Reason | Alternatives | Advantages | Disadvantages |
|---|---|---|---|---|---|
| ADR-1 | Modular monolith | Medium scope/small team; lightweight deterministic logic | Microservices | Easy deploy/debug/transactions; low ops | Modules need discipline; scale together |
| ADR-2 | React SPA + REST | Requested split; modest SEO; Vite build | Full-stack React framework | Simple client/API boundary | Separate deploy/CORS; no SSR |
| ADR-3 | PostgreSQL + Prisma | Relational data and migrations | Document DB/SQL only | Constraints, joins, readable schema | ORM/version/generator choice |
| ADR-4 | Deterministic rules/content score | Explicit no-ML constraint | ML/external/manual-only | Cheap, testable, transparent | Curated metadata and weights matter |
| ADR-5 | Per-skill evidence + global canonical-skill activity | Skills differ; completion is not proficiency | One track score/status in roadmap | Accurate and regeneration-safe | Track objectives must preserve canonical skill meaning |
| ADR-6 | JavaScript/CommonJS backend with Prisma 7 `prisma-client` CJS `.cts` output and Node 24.12+ type stripping | Keep approved JS/CommonJS while avoiding the deprecated generator and Prisma 8 RC | Legacy JS generator; TS/ESM app; alternate data layer | Stable Prisma line; no authored TypeScript requirement; direct adapter path | Phase 0 must prove generated output is erasable under Node |
| ADR-7 | All published resources must pass free-access verification; no pricing tiers or cost classification | Product and owner explicitly require a completely free service | Store cost enum/filter or allow paid content | No misleading price options; minimal data model | Admin must recheck access and unpublish if it becomes paid |
| ADR-8 | Immutable roadmap versions + per-user-skill progress | Profile changes should not rewrite history/reset completion | Mutate roadmap in place | Audit/history/reuse | Retention/storage decision |

### Risks and mitigation

| Risk | Likelihood/impact | Mitigation |
|---|---|---|
| Sparse/poor resource mappings | Medium/high | Coverage dashboard, required mappings, reviewed seed, explicit no-match. |
| Weights/bands unreliable | High/high | Confidence/provenance, provisional cutoffs, expert fixtures, pilot/versioning. |
| Cycles/cross-track prerequisite gaps | Medium/high | Transactional cycle check, publish validation, sort failure, textual admin editor. |
| Regeneration loses/duplicates progress | Medium/high | Progress keyed user/skill, immutable snapshot, transaction, concurrency tests. |
| Generated Prisma client syntax conflicts with native Node type stripping | Medium/high | Pin Node 24.12+, use current generator `.cts` CJS output, and make a compatibility smoke check a Phase 0 gate; stop for owner decision if it fails. |
| Long roadmap abandonment | Medium/medium | Ask availability, show effort, phase chunks, skip/regenerate, pilot. |
| Assessment gaming/short quiz | Medium/medium | Adequate sample, immutable attempts, separate evidence, confidence, no credential claim. |
| Resource becomes paid or access metadata goes stale | Medium/high | Require free-access verifier/date to publish; recheck periodically; URL/access changes clear verification and unpublish. |
| Scope grows into AI/social/services | High/medium | Keep exclusions/DoD; separate approval for additions. |
| Over-retention of learning data | Low/high | Minimize fields, decide deletion/anonymization, restrict admin, backups. |
| Excess abstractions | Medium/medium | Selective module-local repositories; add only when complexity proves value. |

## 16. Final Review

- Modular monolith uses independent feature modules and incremental vertical slices; admin routes remain with their owning domain modules.
- Backend application code is JavaScript/CommonJS; Prisma 7 stable generation is configured for CJS `.cts` output and Node 24.12+ type stripping, with compatibility smoke check first.
- Recommendation is hybrid rule-based/content-based, deterministic, per-skill, with no ML/Python or paid service.
- There are no paid plans, subscriptions, premium features, payments, monetization, resource cost enum, or cost filter. Publication requires verified free access.
- Evidence is user-managed and optionally self-verified; the UI does not imply independent verification.
- Goal is a stored/displayed note and has no algorithm effect.
- Schema, API, frontend, roadmap, and tests use matching free-access, self-verification, and note-only semantics.
- Canonical skill progress remains global as previously planned; activity is distinct from skill proficiency and does not satisfy targets/prerequisites by itself.
- Assessment difficulty weights and the answered-question score formula are aligned; incomplete-attempt submission behavior remains unresolved and blocks the Assessment slice until owner confirmation.
- No migrations, application code, dependencies, or application tests were created/run in this planning update.
- Architecture is ready for the next approved stage after explicit approval, beginning with the Phase 0 compatibility smoke check. Assessment submission/rubric, catalog target/effort authorship, and language scope remain owner decisions for their relevant feature slices; data retention and free deployment details remain release-stage owner decisions.

## 17. Research Sources

Official stack documentation checked 2026-12-17:

- React framework recommendation and from-scratch option: [Creating a React App](https://react.dev/learn/creating-a-react-app), [Build a React App from Scratch](https://react.dev/learn/build-a-react-app-from-scratch).
- Express 5 behavior: [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5/).
- Server-state cache purpose: [TanStack Query React overview](https://tanstack.com/query/latest/docs/framework/react/overview).
- Current Prisma status: [Prisma ORM 7](https://www.prisma.io/docs/orm/v7), [Prisma ORM 7 setup paths](https://www.prisma.io/docs/v7/getting-started).
- Prisma 7 JavaScript-runtime-compatible TypeScript generator, CJS module format, `.cts` output, and deprecated legacy JS generator: [Generators (Prisma ORM v7)](https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators).
- Node.js 24.12 stable built-in TypeScript type stripping and `.cts` support: [Node.js TypeScript modules](https://nodejs.org/download/release/latest-v24.x/docs/api/typescript.html).
- Prisma 7 PostgreSQL driver adapter and supported Node/PostgreSQL versions: [Database drivers](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers), [system requirements](https://www.prisma.io/docs/orm/v7/reference/system-requirements), [supported databases](https://www.prisma.io/docs/orm/v7/reference/supported-databases).

No external domain research was needed; product assumptions are identified above.
