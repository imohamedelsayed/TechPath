# TechPath Architecture Review

**Audit date:** 2026-12-17  
**Scope:** Review of the planning documents only: [findings.md](findings.md), [task_plan.md](task_plan.md), and [progress.md](progress.md). No application code or running system was available to inspect.

## 1. Executive Summary

This is the follow-up consistency review after the owner confirmed JavaScript/Node/Express, feature-by-feature modules, hybrid rule/content recommendations, no ML/Python, fully free resources/services/plans, learner-managed evidence verification, a note-only goal, and basic accounts.

The affected planning sections are now aligned. The architecture retains the React SPA, Express modular monolith, PostgreSQL/Prisma, per-skill assessment, and versioned roadmaps. Pricing fields/filters and payment functionality are removed; a narrow admin free-access verification record remains to ensure published resources satisfy the all-free rule. Feature contracts now cover purpose, logic, data, endpoints, validation, authorization, UI, dependencies, and tests.

The prior High findings around stack choice, pricing, progress semantics, and ranking have been addressed. Assessment schema fields now align with the existing difficulty-weighted formula, but incomplete-attempt submission and the assessment rubric still require owner confirmation before that feature slice. Track target/effort authorship and single- versus multi-language scope also remain open for their relevant slices. No application code or migrations exist. The architecture is **ready for the next approved stage**, beginning with the Prisma/Node compatibility smoke check and independent public catalog work. The smoke check must pass before feature implementation; data retention remains a release-stage owner decision.

### Finalization findings

- JavaScript/CommonJS remains the authored backend. Prisma ORM 7 stable uses the current generator in CJS `.cts` mode, with Node 24.12+ type stripping; Phase 0 verifies the generated output and adapter.
- No paid plan, premium feature, paid service, paid resource, billing, payment gateway, pricing enum, or price filter exists.
- Learner evidence can be self-verified, and is labeled as a learner assertion, not independent review. Goal notes are descriptive only. Basic accounts exclude recovery/email/MFA flows.
- Assessment scoring retains the existing difficulty weights and answered-question denominator; whether incomplete attempts can submit or how skipped answers are handled remains an owner decision before the Assessment slice.
- Progress remains global per canonical skill, while mastery and prerequisite satisfaction are based on evidence, not activity status.
- The detailed feature/dependency contracts are in [findings.md](findings.md#3-system-architecture); unresolved release policy is listed in Section 16.

## 2. Current Architecture Overview

The proposed system is a React single-page application, built with Vite and Tailwind CSS, calling a versioned Express REST API. The API is a modular monolith using Prisma and PostgreSQL. The planned domain includes users/roles/sessions, tracks and skills, prerequisites, assessments and evidence, learning resources, recommendations, roadmap snapshots, and user progress.

The product evaluates proficiency per skill, keeps unknown proficiency distinct from beginner, applies deterministic content matching and scoring, orders unmet skills through a prerequisite DAG, then saves an immutable roadmap version. Admins curate catalog content. The blueprint has no deployed code, seed catalog, or production data at audit time.

The confirmed choices are carried into the module contracts. Feature modules own their API and domain validation; admin routes live with the data-owning module. See the feature contracts and dependency order in [findings.md](findings.md#3-system-architecture).

## 3. Requirements Audit

The primary learner journey is represented: browse a track, assess skills, view per-skill results, receive recommendations, generate/follow a roadmap, update progress, and regenerate while retaining history. The admin role can curate tracks, skills, prerequisites, questions, and resources. The scope is plausible for a medium academic project if each feature is delivered as a thin end-to-end slice.

The learner goal is now explicitly a note, the account scope is basic email/password with learner/admin roles, and resource publication is limited to verified free access. Account deletion/data retention is still a release-stage policy decision; no email-based account feature is included in v1.

### AUD-02 — Free-text learner goal has no defined behavior

- **Description:** The initial draft stored a free-text goal without defining its effect on recommendations.
- **Why it matters:** The UI could imply that free text personalizes results when it has no effect. It also leaves API and acceptance tests unclear.
- **Severity:** Medium.
- **Recommended solution:** For v1, label the field as a learner note and explicitly state it does not change ranking. If personalization is intended, define structured skill/level overrides or a bounded goal taxonomy and specify how conflicts with track targets are resolved.
- **Supporting evidence:** [findings.md, requirements](findings.md#1-requirements-analysis), [findings.md, recommendation profile](findings.md#5-recommendation-engine).
- **Project owner approval required:** No; the owner confirmed a note-only goal.
- **Status:** Resolved. The owner confirmed Goal: Note. The field is `goal_note`, displayed to the learner and excluded from scoring, ranking, and roadmap inputs.

### AUD-03 — Account lifecycle and data-retention requirements are incomplete

- **Description:** The initial draft did not distinguish basic account scope from recovery/verification features or set data-retention policy.
- **Why it matters:** These decisions affect the user journey, auth schema, support responsibilities, and retention of quiz, project, and roadmap history. The blueprint itself says deletion/anonymization must be decided before production.
- **Severity:** Medium.
- **Recommended solution:** Decide which lifecycle functions are required for the academic pilot. Document the chosen recovery/verification behavior and the deletion or anonymization policy before release; keep unneeded flows explicitly out of v1 scope.
- **Supporting evidence:** [findings.md, relationships and constraints](findings.md#4-database-design), [findings.md, REST API](findings.md#10-rest-api-design), [findings.md, security](findings.md#12-security-and-validation).
- **Project owner approval required:** Yes for production data retention/deletion only.
- **Status:** Basic account scope resolved: email/password, profile, access/refresh sessions, and learner/admin roles only; recovery, email verification, social login, MFA, and notifications are outside v1. Account deletion/data retention remains open for release and is not a feature-slice blocker.

### AUD-17 — Verified facts, seed data, and assumptions need a clear boundary

- **Description:** No real track curriculum or resource inventory was supplied for this documentation update. The architecture now requires an admin-recorded free-access evidence URL, verifier, and date before resource publication.
- **Why it matters:** Recommendations are only as credible as the catalog data. A future demo could accidentally present hypothetical track mappings or free-access checks as verified content.
- **Severity:** Medium.
- **Recommended solution:** Keep proposed examples labeled as proposed. Populate and review the resource catalog during its feature slice. Record the resource URL separately from free-access evidence; do not claim content accuracy before the records are checked. There is no price amount or pricing history to collect.
- **Supporting evidence:** [findings.md, learning resource management](findings.md#9-learning-resource-management), [findings.md, research sources](findings.md#17-research-sources). No resource inventory was present in the reviewed files.
- **Project owner approval required:** No for the stated admin-curation workflow; actual catalog entries remain future work.
- **Status:** Data population remains future work; the architecture contract is resolved by the admin-owned curation and free-access verification flow.

## 4. Architecture Audit

The separation between SPA, API, domain logic, and database is appropriate. Module boundaries should follow product capabilities and keep scoring, assessment, catalog, roadmap, and identity rules out of route handlers. Explicit DTOs and service-level ownership checks are useful.

The updated plan names feature boundaries and a dependency-ordered implementation sequence. Shared DTOs, module-owned routes, validation, authorization, and feature-level checks support independent slices. Operational health and generation retry semantics have also been made explicit.

### AUD-05 — Delivery phases are not yet a feature-by-feature workflow

- **Description:** The development roadmap groups work into broad layers/phases (identity/catalog, assessment, recommendation engine, roadmap, complete UX). It does not define independently reviewable end-to-end slices for each feature.
- **Why it matters:** UI/API/data contracts can drift, integration issues appear late, and “phase complete” can mean that only part of the learner journey works.
- **Severity:** Medium.
- **Recommended solution:** Within the existing scope, define vertical slices such as registration/profile, catalog browsing, assessment submission/results, recommendation display, roadmap/progress/regeneration, and admin curation. For each, deliver migration/schema, validation, service, endpoint/DTO, UI states, authorization, tests, and acceptance criteria before marking it complete. Keep a short integration checkpoint after each slice.
- **Supporting evidence:** [findings.md, development roadmap](findings.md#14-development-roadmap), [task_plan.md, implementation milestones](task_plan.md).
- **Project owner approval required:** No; this is a delivery refinement within the approved scope.
- **Status:** Resolved. [findings.md](findings.md#3-system-architecture) now defines seven feature contracts and a dependency-ordered vertical-slice plan with a per-feature verification checklist.

### AUD-16 — Operational and API contracts need a few explicit behaviors

- **Description:** The initial plan did not specify operational health endpoints, list ordering, or duplicate-generation behavior.
- **Why it matters:** Frontend and backend work can interpret filters, sorting, timeouts, and retries differently. A client retry after a timeout could create confusing duplicate roadmap versions unless serialization and retry behavior are explicit.
- **Severity:** Medium.
- **Recommended solution:** Expose minimal liveness/readiness endpoints; define stable list ordering and post-filter pagination totals; make each accepted generation request create one new version, serialize concurrent requests, return 409 for a competing request, and disable duplicate client submissions while pending. Complete detailed DTO examples per feature slice.
- **Supporting evidence:** [findings.md, REST API conventions](findings.md#10-rest-api-design), [findings.md, personalized roadmap](findings.md#8-personalized-roadmap), [findings.md, security](findings.md#12-security-and-validation).
- **Project owner approval required:** No for API details and health checks; approval is needed only if hosting/operational scope is expanded.
- **Status:** Resolved in the API conventions and roadmap generation contract.

## 5. Technology Stack Review

### Confirmed JavaScript compatibility baseline

Use **Node.js 24.12 or newer**, **CommonJS JavaScript** for authored backend files, **Express 5**, stable **Prisma ORM 7**, PostgreSQL 18, and a PostgreSQL driver adapter such as `pg` with `@prisma/adapter-pg`. Configure Prisma's current `prisma-client` generator with explicit output, `moduleFormat = "cjs"`, `generatedFileExtension = "cts"`, and `importFileExtension = "cts"`. Node's built-in TypeScript type stripping became stable in Node 24.12; this applies only to Prisma-generated erasable `.cts` source. No application TypeScript is planned. The Phase 0 compatibility check must verify actual generated output and adapter/CLI behavior before feature code.

Prisma 7 is the supported stable line; Prisma 8 is still a release candidate. Prisma's generator docs support CJS output and `.cts` files, while Node 24.12+ supports stripping erasable TypeScript syntax. Prisma 7 requires an explicit generator output path and a driver adapter for direct PostgreSQL connections. Sources: [Prisma release status](https://www.prisma.io/docs/orm/release-status), [Prisma ORM 7 generator docs](https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators), [Prisma ORM 7 database drivers](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers), [Node.js TypeScript support](https://nodejs.org/download/release/latest-v24.x/docs/api/typescript.html), [Prisma supported databases](https://www.prisma.io/docs/orm/v7/reference/supported-databases).

Express 5, Vite/React/Tailwind, PostgreSQL 18, and the existing CommonJS Jest/Supertest plan remain compatible with the selected direction. Sources: [Node.js release schedule](https://nodejs.org/en/about/previous-releases), [Vite guide](https://vite.dev/guide/), [Express support](https://expressjs.com/en/support/), [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/), [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite).

### AUD-01 — Node/CommonJS/Prisma generator compatibility (High)

- **Description:** The initial plan had not selected a generator/runtime combination for JavaScript/CommonJS.
- **Why it matters:** A deprecated generator or non-loadable generated client would block setup or force an unapproved language change.
- **Severity:** High.
- **Recommended solution:** Use the selected baseline above and make generation, `.cts` loading, adapter connectivity, and Prisma CLI commands a setup gate.
- **Supporting evidence:** [Prisma generators](https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators), [Node.js TypeScript support](https://nodejs.org/download/release/latest-v24.x/docs/api/typescript.html), [findings.md stack decision](findings.md#2-stack-evaluation).
- **Project owner approval required:** No; the owner confirmed JavaScript, and this configuration preserves it.
- **Status:** Decision resolved; compatibility remains a Phase 0 verification gate. Do not proceed to feature code if the generated output requires unapproved tooling/language changes.

### AUD-07 — Jest and module system

- **Description:** The earlier concern was Jest's experimental ESM mode.
- **Why it matters:** Module interop can slow tests if the application is ESM.
- **Severity:** Medium.
- **Recommended solution:** The selected backend remains CommonJS, so keep Jest/Supertest. Add React Testing Library as a focused frontend test utility because component-level checks are explicitly required; it adds no runtime framework.
- **Supporting evidence:** [findings.md testing strategy](findings.md#13-testing-strategy-planned-none-run), [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/).
- **Project owner approval required:** No.
- **Status:** Resolved for the selected CommonJS architecture.

### Frontend stack check

Vite, React, Tailwind, React Router, TanStack Query, React Hook Form, and Zod remain the selected frontend tools. Vite and Tailwind provide the SPA build/integration; the separate Express REST API is retained. Sources: [React app guidance](https://react.dev/learn/creating-a-react-app), [Vite guide](https://vite.dev/guide/), [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite).

## 6. Database and ERD Review

The model is broadly normalized and covers the major journeys: user/role/session, tracks, skills, track mappings, prerequisites, assessments/questions/answers/evidence, user skill levels, resources/mappings, preferences, roadmaps/phases/skills/resources, and progress. Composite keys and constraints are mostly appropriate. PostgreSQL foreign keys do not automatically create indexes on referencing columns, so the blueprint's explicit FK/index review is sound. See [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).

The follow-up resolves the schema inconsistencies without changing the selected global canonical-skill progress model: activity and proficiency are separate, assessment point fields are removed in favor of the difficulty-weighted formula, roadmap estimates remain nullable, and evidence verification is self-managed.

### AUD-08 — Global skill progress can leak completion across track objectives (High)

- **Description:** UserSkillProgress is keyed by user_id + skill_id and completion can satisfy prerequisites. TrackSkill and RoadmapSkill can carry different target proficiency and learning objectives for the same reusable skill.
- **Why it matters:** Completing one track's objective could mark a more demanding objective complete in another track. Progress completion is also not equivalent to demonstrated proficiency, which the blueprint correctly distinguishes elsewhere.
- **Severity:** High.
- **Recommended solution:** Preserve UserSkillProgress keyed by user+canonical skill as previously selected. Define skill outcomes as canonical across tracks; contextual track objectives do not redefine them. Progress records learner activity only. It never satisfies a target/prerequisite; UserSkillLevel evidence must meet the target floor. Display activity and mastery separately.
- **Supporting evidence:** [findings.md, database table specification](findings.md#4-database-design), [findings.md, skill profile and gaps](findings.md#5-recommendation-engine), [findings.md, personalized roadmap](findings.md#8-personalized-roadmap).
- **Project owner approval required:** No; the existing global per-skill model is retained and its semantics are now explicit.
- **Status:** Resolved in the architecture contract; feature tests enforce that activity is not mastery.

### AUD-09 — Assessment score has competing weights and an ambiguous denominator (High)

- **Description:** The initial schema had point fields although the scoring formula used difficulty weights and excluded unanswered questions from its denominator.
- **Why it matters:** Two implementations can produce different skill scores for the same attempt, and skipped questions could be treated as if they were never part of the assessment.
- **Severity:** High.
- **Recommended solution:** Keep the existing difficulty-weighted formula over answered questions and remove the unused AssessmentQuestion.points and UserAnswer.awarded_points columns; snapshot is_correct at submit and version the algorithm. Before implementing the Assessment slice, choose whether submit is blocked until complete or how skipped answers affect the result.
- **Supporting evidence:** [findings.md, complete table specification](findings.md#4-database-design), [findings.md, evidence formulas](findings.md#6-assessment-and-skill-evaluation).
- **Project owner approval required:** Yes for incomplete-attempt behavior; no change is proposed to the existing difficulty weights.
- **Status:** Partially resolved. Schema fields are aligned; incomplete-attempt behavior remains open and blocks the Assessment slice.

### AUD-11 — Roadmap estimate nullability does not match the display rule

- **Description:** TrackSkill and Skill estimates can be null and the roadmap text says an unknown estimate should be displayed as unavailable, but RoadmapPhase and RoadmapSkill estimates are non-null.
- **Why it matters:** Generation must invent a value, fail, or misrepresent unknown estimates as zero. Zero hours is a valid value in the schema but has different meaning from unavailable.
- **Severity:** Medium.
- **Recommended solution:** Make snapshot estimate fields nullable or store an explicit estimate status/source alongside an optional value. Do not use zero for unknown. Define whether phase estimates are sums of known skill estimates and display partial totals as incomplete.
- **Supporting evidence:** [findings.md, complete table specification](findings.md#4-database-design), [findings.md, personalized roadmap](findings.md#8-personalized-roadmap).
- **Project owner approval required:** No; this is a consistency fix, unless the owner wants mandatory catalog estimates.
- **Status:** Resolved. Roadmap phase/skill estimate snapshots are nullable; unknown stays unavailable.

### AUD-13 — Evidence review columns imply a missing reviewer workflow

- **Description:** The initial schema implied an administrator/faculty review flow, but the owner confirmed learner-managed evidence and verification.
- **Why it matters:** The database would advertise trust states that the application cannot produce or govern. An unreviewed learner statement must not be displayed as verified skill evidence.
- **Severity:** Medium.
- **Recommended solution:** Remove external reviewer states/fields. Allow the evidence owner to edit, delete, and self-verify; retain a self_verified flag/timestamp and label it as a learner assertion. It does not increase score or represent an independent credential.
- **Supporting evidence:** [findings.md, evidence formulas](findings.md#6-assessment-and-skill-evaluation), [findings.md, API design](findings.md#10-rest-api-design), [findings.md, final review](findings.md#16-final-review).
- **Project owner approval required:** No; the owner confirmed self-managed evidence.
- **Status:** Resolved.

### AUD-14 — Roadmap current-state behavior needs a status contract

- **Description:** Roadmap has active, superseded, completed, and archived states, while the current-roadmap endpoint is described as returning active only. Completion can leave no active roadmap, and behavior after completion is unspecified.
- **Why it matters:** The dashboard can show an empty current roadmap even though the learner has a completed plan; concurrent activation and repeated generation also need a clear active-version invariant.
- **Severity:** Medium.
- **Recommended solution:** `GET /roadmaps/current` returns the active roadmap; if none is active, it returns the latest completed roadmap for the requested track; return 404 only when no version exists. Keep one active version per user/track and serialize generation.
- **Supporting evidence:** [findings.md, table specification and constraints](findings.md#4-database-design), [findings.md, personalized roadmap](findings.md#8-personalized-roadmap), [findings.md, REST API](findings.md#10-rest-api-design).
- **Project owner approval required:** No for the status contract; yes if the product wants a different meaning of “current.”
- **Status:** Resolved in the API contract.

## 7. Recommendation Engine Review

The deterministic approach is implementable with the planned data and is suitably explainable. TrackSkill supplies targets; UserSkillLevel and evidence supply skill estimates; prerequisites form a DAG; ResourceSkill supplies curated mappings; resource metadata supports ranking. Keeping weights versioned and returning component scores/warnings is a strong choice.

The follow-up defines recommendations per skill, with free-access verification as a rule-based eligibility condition and four content-match score components. The note-only goal is excluded. No cross-skill aggregate or price component is used.

### AUD-12 — Recommendation filters and score are not fully operational (High)

- **Description:** The initial blueprint left cross-skill relevance aggregation and price filters ambiguous.
- **Why it matters:** Developers can implement incompatible rankings, divide by zero on a mastered/no-gap set, or show stale/unknown data as suitable. A score that cannot be reproduced from returned explanations is not meaningfully explainable.
- **Severity:** High.
- **Recommended solution:** Return grouped per-skill recommendations. For each skill, relevance is its ResourceSkill.relevance; no cross-skill denominator is needed. Apply free-access verification as rule-based eligibility, not a score component. Keep language/effort neutral fallbacks and stable tie-breaks.
- **Supporting evidence:** [findings.md, resource filters and matching score](findings.md#5-recommendation-engine), [findings.md, missing data](findings.md#5-recommendation-engine), [findings.md, resource management](findings.md#9-learning-resource-management).
- **Project owner approval required:** No; the user confirmed the hybrid and all-free scope.
- **Status:** Resolved in [findings.md](findings.md#5-recommendation-engine).

## 8. Learning Resources and Pricing Review

The owner confirmed all plans, services, and learning resources must be free. The schema removes cost/budget enums and public/admin cost filters; there is no billing/payment gateway, premium feature, paid service, subscription, or monetization functionality. A narrow free-access verification record remains for an internal purpose: admins record who checked the resource, when, and an evidence URL before publication. If payment becomes required, unpublish the resource. This verification is separate from resource type, difficulty, and language metadata.

### AUD-06 — Pricing model can represent paid options (High)

- **Description:** The initial blueprint contained Free/Paid/Unknown cost values and a learner budget filter.
- **Why it matters:** Those fields would imply paid options that the owner explicitly excluded and could allow inaccessible recommendations.
- **Severity:** High.
- **Recommended solution:** Remove price/cost and budget fields, enums, filter parameters, and payment/monetization endpoints. Keep only free-access verification provenance needed for publishing.
- **Supporting evidence:** [findings.md schema](findings.md#4-database-design), [findings.md resource policy](findings.md#9-learning-resource-management).
- **Project owner approval required:** No; the owner explicitly confirmed a free-only product.
- **Status:** Resolved.

## 9. Project Evidence Review

No actual learning-resource inventory or track/roadmap source material was included in the reviewed files, so no course credibility, curriculum coverage, or resource mapping is claimed as verified. The schema now records the learning URL separately from free-access evidence URL, verifier, and date. Resource data still needs to be curated during its feature slice.

### AUD-10 — Resource and curriculum provenance is too thin for reliable recommendations (Medium)

- **Description:** No real content set was supplied for review. LearningResource now stores external_url, free_access_evidence_url, verifier, and check date; track/skill curriculum references have not been populated or reviewed.
- **Why it matters:** A working link does not by itself verify that its mapped content is relevant or free. The product must not present proposed curriculum or resource claims as checked before curation.
- **Severity:** Medium.
- **Recommended solution:** During the Resource and Catalog feature slices, manually review a small seed set, record free-access evidence and review date, and label proposed track material until verified. Do not add price amounts or paid classifications.
- **Supporting evidence:** [findings.md, resource schema](findings.md#4-database-design), [findings.md, learning resource management](findings.md#9-learning-resource-management). No resource/track source inventory was present in the workspace.
- **Project owner approval required:** No for the v1 workflow; admin curation and verification are already part of scope.
- **Status:** Architecture resolved; content population remains a feature deliverable and is not represented as complete.

## 10. API Design Review

The API conventions cover versioning, UUIDs, JSON, pagination, DTOs, common statuses, safe errors, Zod validation, ownership derivation, and answer-key protection. The endpoint inventory covers the main learner and admin domains. The audit did not identify a need for extra service boundaries or broad API expansion.

API routes and feature-level validation/auth contracts now match the confirmed scope: preferences have no budget field, resource reads have no cost filter, evidence has owner-managed edit/delete/self-verify routes, and resource publication requires an admin free-access check. The compact endpoint inventory remains a planning contract; request schemas and examples are specified alongside each implementation slice.

### AUD-15 — Endpoint contracts and query behavior are underspecified in places

- **Description:** Many endpoint entries summarize request and response fields rather than defining full DTOs; sorting is not consistently specified even though the audit brief calls for it. Some important errors are listed, but there is no endpoint-by-endpoint acceptance matrix.
- **Why it matters:** Frontend and API implementations may disagree on nullability, filter precedence, pagination, sorting, or validation errors. This is likely to surface late without a shared contract.
- **Severity:** Medium.
- **Recommended solution:** Keep the endpoint inventory and feature contracts in [findings.md](findings.md#3-system-architecture) as the shared source of truth. Complete request/response schemas and examples for each route within its feature slice; public resource sorts/filters and recommendation tie-breakers are defined in the domain rules.
- **Supporting evidence:** [findings.md, REST API design](findings.md#10-rest-api-design), [findings.md, development roadmap](findings.md#14-development-roadmap).
- **Project owner approval required:** No; this is contract detail within the agreed REST design.
- **Status:** Resolved for planning scope; detailed DTO examples are a feature-slice deliverable.

## 11. Security Review

The plan already includes rate limiting, explicit CORS, secure refresh cookies, token rotation/reuse detection, RBAC, ownership checks, input validation, safe errors, secret validation, least-privilege DB access, and no server-side fetching of submitted resource URLs. These are good baseline controls.

The architecture uses bcrypt as previously selected, limits password input safely, rotates/revokes refresh sessions, validates ownership/roles, and keeps access tokens short-lived. Refresh requires strict Origin and a CSRF custom header in addition to secure cookie attributes; after logout, an already issued access JWT can remain valid until its 15-minute expiry. CSP and deployment-specific rate-limit storage remain release hardening tasks. See [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) and [Express security best practices](https://expressjs.com/en/advanced/best-practice-security/).

### AUD-18 — Password hashing should use current OWASP guidance

- **Description:** The blueprint specifies bcrypt but does not set a work factor or its input-length behavior.
- **Why it matters:** Weak parameters reduce resistance to offline guessing; bcrypt has a 72-byte input limit that must be handled deliberately.
- **Severity:** Medium.
- **Recommended solution:** Keep bcrypt as previously selected; tune its work factor on the target runtime, reject overlong input at the documented 72-byte limit, and never silently truncate. The implementation slice verifies boundary behavior.
- **Supporting evidence:** [findings.md, security](findings.md#12-security-and-validation), [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- **Project owner approval required:** No; no algorithm change is proposed.
- **Status:** Resolved in the security contract; target-runtime tuning is a setup task.

### AUD-19 — Cookie/refresh flow needs explicit CSRF and access-token revocation behavior

- **Description:** The initial plan did not specify a CSRF header or post-logout access-token window.
- **Why it matters:** SameSite settings are not a complete CSRF strategy in every deployment context, and a revoked refresh session does not revoke an already issued access token until it expires unless requests check session state.
- **Severity:** Medium.
- **Recommended solution:** Keep refresh cookie HttpOnly/Secure/SameSite, require strict Origin validation and a CSRF custom header on cookie-authenticated writes, ensure GET requests never mutate state, and document the 15-minute maximum post-logout access-token window. Authenticated application writes use bearer tokens.
- **Supporting evidence:** [findings.md, data flow and auth](findings.md#3-system-architecture), [findings.md, security](findings.md#12-security-and-validation), [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [Express security practices](https://expressjs.com/en/advanced/best-practice-security/).
- **Project owner approval required:** No; the bounded 15-minute window and CSRF controls are documented.
- **Status:** Resolved.

### AUD-20 — Browser security headers and deployed rate-limit storage are not explicit

- **Description:** HTTPS, secure headers, validation, and rate limiting are present in broad terms, but the plan does not specify Helmet/CSP or whether rate limits remain correct with more than one API instance.
- **Why it matters:** A default or misconfigured CSP can weaken XSS defense, and in-memory rate limits can be bypassed across multiple instances or reset on restart.
- **Severity:** Medium (low for a single-instance academic pilot; elevated before a multi-instance public release).
- **Recommended solution:** Use Helmet with a reviewed Content Security Policy and verify it against the app's asset/API origins. Use a shared rate-limit store only if deployment has multiple instances; otherwise document the single-instance limit. Keep output escaping and safe rendering as the primary XSS defenses.
- **Supporting evidence:** [findings.md, security](findings.md#12-security-and-validation), [Express security best practices](https://expressjs.com/en/advanced/best-practice-security/), [OWASP CSP Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html), [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- **Project owner approval required:** No for a single-instance pilot; deployment topology approval is needed before selecting shared infrastructure.
- **Status:** Deferred to release hardening; no paid shared service is introduced in the architecture.

## 12. Testing Strategy Review

The plan requires Jest/Supertest API and service checks, PostgreSQL integrity tests, feature-specific recommendation fixtures, React Testing Library component checks, keyboard review, and a small manual end-to-end acceptance pass. No tests were run because this update is documentation-only and there is no application implementation.

### AUD-21 — Frontend and critical end-to-end coverage are missing

- **Description:** The initial test plan emphasized backend tests and omitted repeatable React component checks.
- **Why it matters:** The project can pass API tests while the core flows fail in the browser, especially assessment answer submission, recommendation explanations, and roadmap regeneration.
- **Severity:** Medium.
- **Recommended solution:** Add focused React Testing Library tests for forms, loading/error, assessment, evidence self-verification, recommendation explanations, free-access dates, and roadmap mastery/activity states. Add keyboard and accessibility checks. Keep end-to-end verification as a small manual acceptance pass for v1.
- **Supporting evidence:** [findings.md, testing strategy](findings.md#13-testing-strategy-planned-none), [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/).
- **Project owner approval required:** No; this is a test utility and no runtime framework is added.
- **Status:** Resolved in the testing plan.

## 13. Feature Dependencies Review

The feature dependency chain is setup → account shell → track/skill catalog → free-resource catalog → assessment/profile/evidence → hybrid recommendations → roadmap/progress → hardening. Admin routes/UI ship with the data-owning Catalog, Resource, and Assessment modules, avoiding a separate duplicate domain. Each slice includes API, data, UI, authorization, tests, and acceptance checks together.

Public catalog browsing can proceed independently from account creation; admin writes require Account role middleware. Scoring can be prototyped with fixtures before persistence, but integration into learner results follows Assessment. See [findings.md feature dependency order](findings.md#3-system-architecture).

## 14. Technical Risk Register

| ID | Risk | Severity | Mitigation / decision |
|---|---|---|---|
| AUD-01 | Generated Prisma `.cts` output may include syntax Node type stripping cannot load | Medium | Phase 0 smoke-check generation, CommonJS loading, adapter connection, and migration commands. Stop for owner approval if extra compiler/language tooling is required. |
| AUD-09 | Submit behavior for unanswered assessment questions is not owner-approved | High | Do not implement Assessment submission until the owner selects whether incomplete attempts are blocked or scored under a defined rule. |
| AUD-10 | No real catalog/track seed data has been verified yet | Medium | Populate only reviewed content during Catalog/Resource slices; keep examples marked proposed until checked. |
| AUD-03 | Account data deletion/retention policy is undecided | Medium before public release | Keep the basic account scope; decide retention/anonymization before production data is collected. |
| AUD-20 | CSP and rate-limit storage depend on deployment topology | Low for a single-instance pilot; Medium for multi-instance release | Review CSP and choose storage consistent with the host; no paid service may be introduced. |

The earlier design issues AUD-02, AUD-05 through AUD-08, AUD-11 through AUD-16, AUD-18, AUD-19, and AUD-21 are resolved in the updated planning sections. AUD-09 remains open on incomplete-attempt behavior. No new feature or AI-assistance risk requires scope expansion; use small reviewed slices, explicit contracts, and feature-level checks.

## 15. Recommended Architecture Decisions

1. Keep React SPA + REST API in a modular monolith with independent feature modules and vertical delivery slices.
2. Authored backend code is JavaScript/CommonJS on Node 24.12+ and Express 5. Use stable Prisma ORM 7 with the current generator in CJS `.cts` mode, explicit output, PostgreSQL adapter, and PostgreSQL 18. Do not use Prisma 8 RC or deprecated `prisma-client-js`.
3. Keep the service entirely free: no paid plans/services/resources, premium features, billing, payment gateway, or monetization. Publish resources only after an admin records free-access evidence.
4. Keep recommendations hybrid and deterministic: rule-based eligibility/graph handling plus content-based per-skill relevance, level, language, and effort. No ML, Python, or paid service.
5. Let learners own and self-verify their practical evidence; label that status as a learner assertion. Keep the goal field as a note only.
6. Keep basic email/password accounts with learner/admin roles and the existing bcrypt choice, with safe input limits, refresh rotation, CSRF protection for cookie-authenticated writes, and a documented 15-minute access-token window.
7. Retain global progress for canonical skills, distinct from proficiency. Keep the existing difficulty-weighted quiz formula over answered questions; the incomplete-attempt submission rule remains for owner approval before the Assessment slice.
8. Use Jest/Supertest for CommonJS API/backend tests and React Testing Library for focused UI checks. Complete each feature's data/API/validation/auth/UI/tests together.

## 16. Remaining Decisions Requiring Project Owner Approval

1. **Assessment policy:** Confirm whether submission requires every required answer or how skipped answers are handled, and approve or provide the score band/rubric. This blocks the Assessment slice, not setup or public catalog work.
2. **Catalog content ownership:** Decide who authors and approves track target bands and effort estimates before catalog content is curated.
3. **Language scope:** Confirm whether v1 stays single-language or needs multiple preferred languages before the affected catalog/recommendation UI is built.
4. **Account data retention:** Decide deletion/anonymization and retention periods before production learner data is collected. Basic account v1 excludes password recovery, email verification, social login, MFA, and notifications.
5. **Hosting/deployment:** Select a deployment approach that introduces no paid service. Hosting, domain, backup schedule, and operational topology remain undecided until release planning.
6. **Compatibility fallback (conditional):** If Phase 0 proves Prisma-generated `.cts` output cannot run on Node 24.12+ without additional compiler/language changes, stop and request owner approval before changing the JavaScript/CommonJS decision.

## 17. Final Implementation Readiness Assessment

**Status: Ready for the next approved stage with documented feature gates.** The documented architecture reflects the confirmed decisions and defines feature boundaries, dependencies, and verification requirements. After explicit approval, setup/compatibility verification and independent public catalog work can begin. Assessment and content/recommendation choices remain gated by the owner decisions above. This report does not authorize implementation.

The following items remain for their appropriate stage: confirm assessment submission and rubric policy; assign catalog target/effort authorship; confirm language scope; decide account data retention and free deployment details before release; populate the catalog with verified content in its feature slices; and stop for owner approval if the Prisma/Node compatibility gate requires an unapproved tool or language change.

**Audit boundary:** Documentation only. No application code, dependencies, database migrations, or application tests were created or run. `findings.md` contains the updated detailed schema, feature contracts, API, security, tests, and incremental implementation sequence.
