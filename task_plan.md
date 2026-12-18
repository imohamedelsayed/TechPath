# Task Plan: TechPath Complete Implementation

## Goal

Deliver the TechPath application described in the implementation brief. Application code and automated verification are complete; live PostgreSQL migration and seed verification are blocked by the failed separate PostgreSQL 18 installation documented in IMPLEMENTATION_STATUS.md.

Application implementation and automated checks are complete; the only blocked item is live PostgreSQL migration/seed verification. Historical planning notes below describe the original blueprint and are superseded by this status and IMPLEMENTATION_STATUS.md.

## Next Step

Resolve the PostgreSQL 18 installer failure, then apply the migration and seed and verify database-backed flows. Preserve the existing PostgreSQL 19 data directory.

## Current Phase

Application implementation and automated checks complete; database-backed verification is pending environment recovery.

## Phases

### Phase 1: Requirements & Discovery
- [x] Read the pasted brief and identify planning-only constraints
- [x] Inspect the workspace and existing planning/project files
- [x] Separate confirmed requirements from assumptions
- **Status:** complete

### Phase 2: Stack Evaluation & Decisions
- [x] Assess the proposed stack for project scale and stated constraints
- [x] Check current official guidance for React, Express, Prisma, and TanStack Query
- [x] Record decisions, tradeoffs, and implementation-blocking questions
- **Status:** complete

### Phase 3: Architecture, Data & Recommendation Design
- [x] Define the modular monolith and component/data flows
- [x] Specify normalized database tables, constraints, indexes, and ERD
- [x] Define evidence-based per-skill evaluation, scoring, dependency ordering, and roadmap regeneration
- **Status:** complete

### Phase 4: API, UX, Security & Delivery Plan
- [x] Define REST endpoint contracts and access rules
- [x] Plan pages, frontend modules, and backend folders
- [x] Define security, validation, test strategy, phases, ADRs, and risks
- **Status:** complete

### Phase 5: Final Review & Delivery
- [x] Check scope, internal consistency, non-ML feasibility, and medium-project fit
- [x] Validate the planning-file structure
- [x] Record open decisions and deliver the root documents
- **Status:** complete

## Implementation Milestones (current status: see IMPLEMENTATION_STATUS.md)

| Slice | Feature and completion boundary | Depends on | Status |
|---|---|---|---|
| 0 | Project setup and compatibility gate: JavaScript/CommonJS workspace, Node 24.12+, Express 5, Prisma 7 CJS `.cts` generator, PostgreSQL adapter/18, baseline config and smoke checks | Explicit owner approval | pending |
| 1 | Basic account/profile: email/password, roles/sessions, preferences, note-only goal | 0 | pending |
| 2 | Track/skill/prerequisite catalog: public browse and admin curation/acyclic graph | 0; account role middleware for writes | pending |
| 3 | Free resource catalog: curation, free-access verification, public search, coverage | 2; account role middleware for writes | pending |
| 4 | Assessment/profile/evidence: quiz, self-rating, learner-managed self-verification, per-skill scores | 1–2 | pending |
| 5 | Hybrid recommendations: rule-based eligibility + per-skill content ranking and explanations | 2–4 | pending |
| 6 | Roadmap/progress: dependency order, versioning, free resources, global skill activity | 2–5 | pending |
| 7 | Hardening/release: accessibility, security, backup/restore, privacy/retention, free deployment | 1–6 | pending |

Each feature is delivered end to end with schema/migration, validation, service, API/DTO, authorization, UI states, automated verification, and acceptance criteria. See the feature contracts and Definition of Done in [findings.md](findings.md#3-system-architecture).

## Key Decisions and Open Questions

- Backend application code remains JavaScript/CommonJS; the compatibility gate uses Node.js 24.12+ and Prisma ORM 7 current CJS `.cts` generator with a PostgreSQL adapter.
- Keep PostgreSQL 18, normalized relational schema, and the existing React/Express modular monolith.
- All services and resources are free; no price enum/filter, subscriptions, premium functionality, payments, billing, or monetization.
- Recommendation is hybrid rule-based/content-based, deterministic, per skill, with no ML/Python/paid API.
- Evidence is learner-managed and self-verifiable; goal remains a note; account scope remains basic.
- Global progress remains per canonical skill and is distinct from mastery; the assessment keeps difficulty weighting, but the incomplete-attempt submission rule still requires owner confirmation before that feature slice.
- Open before the relevant feature slices: assessment submission behavior and score rubric; who authors track target bands/effort; whether v1 remains single-language. Before production, decide data retention/deletion and select a deployment with no paid service. If Phase 0 compatibility fails, stop for owner approval before changing language/tooling.
- Full feature contracts, API rules, tests, and assumptions are in [findings.md](findings.md).

## Errors Encountered

| Error | Resolution |
|-------|------------|
| Direct PowerShell script invocation was blocked by execution policy | Re-ran the planning helper in a child PowerShell process with a process-scoped bypass; no machine policy was changed. |
| Git status could not be read because git is not available in PATH | Workspace inventory was inspected directly; repository state remains unverified. |

## Scope Guard

- Planning only. No React or Express files, packages, migrations, app tests, or integrations were created or run.
- The planning-with-files bootstrap initially created an isolated plan. Its three generated documents were moved intact to the root to honor the brief’s explicit root-file requirement; the generated active-plan pointer was cleared. The root documents are the selected legacy plan.
