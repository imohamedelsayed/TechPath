# TechPath API

Base path: `/api/v1`. JSON responses use UTF-8. Protected requests use `Authorization: Bearer <JWT>`. JWTs expire after 12 hours. Authentication reloads the account from the database on every authenticated request, so deleted accounts are rejected immediately and role changes take effect without issuing a new token.

Errors use `{ "error": { "code", "message", "details?", "requestId" } }`. Validation failures return `400 VALIDATION_ERROR`; missing credentials or invalid tokens return `401 UNAUTHORIZED`; non-admin catalog writes return `403 FORBIDDEN`; missing records return `404 NOT_FOUND`; duplicate unique values return `409 CONFLICT` (account email conflicts use `409 EMAIL_IN_USE`); foreign-key failures return `400 INVALID_REFERENCE`; and database initialization failures return `503 DATABASE_UNAVAILABLE`. Login and registration are rate-limited; other routes are not.

## Public catalog

| Method and path | Purpose |
|---|---|
| `GET /health/live` | Process liveness |
| `GET /health/ready` | Database readiness (`503` if unavailable) |
| `GET /tracks?q=&category=&difficulty=&family=` | Search active track levels and their ordered skills/stages (`includeInactive=true` requires ADMIN) |
| `GET /tracks/families` | List learning areas (`TrackFamily` records) ordered by title |
| `GET /tracks/skills?q=` | Search canonical skills (complete result set, ordered by name) |
| `GET /tracks/:slug` | Track detail, family prerequisites, objectives/outcomes, stages, topics, and verified resources ordered by name |
| `GET /resources?q=&type=&difficulty=&language=&pricing=&provider=&family=&track=&sort=&order=&page=&pageSize=` | AND-combined paginated search across all nine formats and `FREE`, `FREEMIUM`, or `PAID` resources (`includeUnverified=true` or `verificationStatus` filter requires ADMIN) |

Resource search details:

- `page` defaults to `1`; `pageSize` defaults to `12` and is capped at `50`. `pagination` includes `page`, `pageSize`, `total`, `pages`, `sort`, and `order`.
- `sort` is one of `name` (default), `difficulty`, `type`, `provider`, or `pricing`; `order` is `asc` (default) or `desc`. Ordering is applied by the database before pagination, with `name` then `id` tie-breakers for deterministic pages. Enum-backed fields (`difficulty`, `type`, `pricing`) follow the PostgreSQL enum order, not alphabetical order.
- `language` matches the primary `language` field and the `languages` array case-insensitively, so `language=arabic` and `language=Arabic` return the same results.
- `family` (or its alias `track`) filters by learning-area slug. `q` searches resource name, description, provider, and mapped skill names.
- Public results only include verified resources (`VERIFIED_FREE` or `VERIFIED`).

## Accounts

`POST /auth/register` accepts `{ "name", "email", "password" }` and returns `201 { "user", "token" }`. Passwords must be 10–72 UTF-8 bytes. `POST /auth/login` accepts `{ "email", "password" }` and returns the same shape. `POST /auth/logout` is stateless and returns `204`; clients discard the token. `GET /auth/me` returns the current account and preferences, including selected tracks.

`PATCH /auth/profile` accepts a non-empty `{ "name"?, "email"? }` and returns `{ "user" }`; duplicate emails return `409 EMAIL_IN_USE`. `PATCH /auth/password` accepts `{ "currentPassword", "newPassword" }` and returns `204`; an incorrect current password returns `401 INVALID_CREDENTIALS`.

`PATCH /auth/preferences` accepts `interests`, `experienceLevel`, `weeklyHours` (1–60), `goalNote`, `careerGoal`, `background`, `preferredLanguage`, `preferredResourceTypes`, `preferredPricing`, and `selectedTrackIds`. Selected track IDs replace the saved selection; an unknown track ID returns `400 INVALID_TRACK_SELECTION` with `details.missingTrackIds`, and an empty array clears the selection.

## Assessment

All assessment routes require authentication.

- `GET /assessments/families` returns available learning areas and resource counts.
- `GET /assessments/history` returns the signed-in learner's saved attempts.
- `POST /assessments/:familySlug/start` creates a version-pinned attempt and returns the first question without answer keys. Any earlier `IN_PROGRESS` attempt for the same learner and learning area is marked `ABANDONED` first. Current bank version 3 asks three questions at each difficulty; two correct answers in a band allow progression, and incomplete evidence remains provisional.
- `GET /assessments/attempts/:id` resumes an owned attempt.
- `POST /assessments/attempts/:id/answer` accepts `{ "questionId", "optionId" }`, stores the answer, adapts the next step, and returns a saved placement when complete. Attempts and topics owned by another learner return `404`.

## Recommendations and catalog administration

`GET /tracks/recommendations` requires a learner account. Results include a deterministic score, `scoreBreakdown`, reasons, skill and prerequisite gaps, readiness evidence, starting point, and current weights. Defaults are interest 25, assessment 30, prerequisites 20, preferences 15, and study time 10; `RECOMMENDATION_WEIGHTS` can configure a valid JSON set totaling 100. Selected tracks receive full interest score and an explicit reason. Advanced tracks require an assessed advanced placement, and every non-beginner track requires assessed evidence for all prerequisite families; tracks below an assessed level in the same family are omitted.

Administrator-only catalog routes:

- `POST /tracks`, `PATCH /tracks/:id` (unknown learning areas return `400 TRACK_FAMILY_NOT_FOUND`), `DELETE /tracks/:id`
- `POST /tracks/skills`, `PATCH /tracks/skills/:id`
- `POST /tracks/skills/:id/prerequisites` with `{ "prerequisiteId" }`; unknown skills return `404 SKILL_NOT_FOUND` and graph cycles are rejected
- `POST /tracks/:id/skills`, `DELETE /tracks/:id/skills/:skillId`
- `POST /tracks/:id/stages` with ordered topic skills, `DELETE /tracks/:id/stages/:stageId`
- `POST /resources` requires an HTTP(S) resource URL and a public access/pricing evidence URL. Provider, languages, pricing, family links, and skill links can be supplied. Unknown linked skill or family IDs return `400 INVALID_RESOURCE_LINKS`. `FREE` maps to `VERIFIED_FREE`; `FREEMIUM` and `PAID` map to `VERIFIED`; `UNKNOWN` maps to `UNVERIFIED`.
- `PATCH /resources/:id` updates resource metadata, pricing, evidence, family links, and skill links, and `DELETE /resources/:id` removes a resource. Published statuses must agree with pricing-derived verification status, duplicate URLs return `409 CONFLICT`, and language labels/lists are trimmed, canonicalized, and deduplicated. Verified `FREE`, `FREEMIUM`, and `PAID` records appear in public search.

## Roadmaps and progress

- `GET /learning/dashboard` summarizes active roadmaps, progress, recommendations (with `reasons` and `readiness`), skill ratings, and recent learning events.
- `POST /learning/roadmaps` accepts `{ "trackId", "assessmentAttemptId?" }`, checks placement and family prerequisites, and stores a personalized roadmap snapshot (`201`). Creating a roadmap for a track the learner already follows is idempotent and returns the existing roadmap with `200`.
- `GET /learning/roadmaps/:id` returns only the signed-in learner's roadmap, snapshot, stages/topics, and verified resources ordered by name.
- `PATCH /learning/progress/:topicId` accepts at least one of `{ "status": "NOT_STARTED|IN_PROGRESS|COMPLETED", "level": 0–100 }`. Ownership is enforced (other learners receive `404 TOPIC_NOT_FOUND`); status changes are recorded in learning history, update the roadmap's `updatedAt`, and `level` is a separate self-reported skill rating. Editing a level preserves an existing assessment-backed `selfReported` flag.
- `PUT /learning/skills/:skillId` accepts `{ "level": 0–100 }` and preserves any existing `selfReported` evidence flag.
- `GET /learning/history` returns the latest 100 status changes.
