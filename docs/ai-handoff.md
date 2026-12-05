# AI Handover — Railway Ticket Booking System (v1)

> **Purpose:** orientation for the next coding agent. Snapshot taken 2026-12-02.
> **Current status 2026-12-05:** this snapshot is stale. Both packages are
> scaffolded; auth, the app shell, login/register, the admin dashboard shell,
> the role-assignment page and its API endpoint exist. See `README.md`,
> `admin-dashboard.md` and `adr/ADR-010-admin-role-assignment.md`.
> **This file is not a decision record.** The governing sources are `../AGENTS.md`
> (rules, wins on conflict) and the documents linked below. Do not duplicate,
> reinterpret or "improve" those documents from this handover; reference them.

---

## 1. Current stage

**Status at snapshot time (2026-12-02):** documentation and skeleton only. No application code, no
business features, no installed packages, no lockfiles, no test files, and no Git
repository (`git` commands currently fail — not initialized). Roadmap stage SP-0
has **not started**; no task has been completed through its definition of done.
Release target is a **local demo only** (no hosting/HTTPS infrastructure work).

Approved planning baseline: `development-roadmap.md` (FINAL v1.0, 8 epics,
T-01…T-48, 7 sprints, 6 milestones), `implementation-backlog.md` and
`requirements-traceability.md` (both FINAL v1.0, approved 2026-12-01).
ADR-005 was revised 2026-12-01; owner confirmations recorded 2026-12-02.

---

## 2. Approved architecture and technology (summary with references)

| Topic | Decision | Source of truth |
| --- | --- | --- |
| Scope | v1 = auth, train search/schedule, seat availability, booking, own bookings, cancellation. No payments, admin roles, inventory mutation, waitlists, notifications, mobile apps. | `PRD.md`, `project-scope.md`, `AGENTS.md` §1 |
| Shape | Next.js App Router frontend + standalone Express REST API; two independent packages `client/`, `server/`; no monorepo tooling; no shared source imports (HTTP only). | `AGENTS.md` §3.1/§3.2, ADR-001, ADR-002, `architecture.md` |
| Language/style | TypeScript strict on both sides; `kebab-case` files; named exports; no `any`, no `console.log`, no default exports except framework requirements; one formatter (Prettier). | `AGENTS.md` §3.5 |
| Data | MongoDB; **native `mongodb` driver**, typed document interfaces and indexes; **no ODM**. `express-validator` for boundary validation; Luxon for dates. Mongoose and Zod are rejected. | ADR-005 (revised), ADR-006, `database-design.md` |
| Auth | JWT in httpOnly cookie `rtb_session`, `SameSite=Lax`, `Max-Age=3600`; server revocation via `tokenVersion`; `scrypt` password hashing; httpOnly cookie avoids `localStorage`. | ADR-003, `AGENTS.md` §5 |
| CSRF/abuse | Origin check on state-changing requests → `403 CSRF_REJECTED`; in-memory rate limits; 16 KB JSON body; `429 RATE_LIMITED`. | ADR-003, `api-specification.md`, `security-and-risk-analysis.md` |
| Concurrency | Unique index on `{ trainId, journeyDate, seatId }` **plus** MongoDB transaction; duplicate → `409 SEAT_CONFLICT`. Requires a local single-node replica set. | ADR-004, `database-design.md` |
| Dates | Journey dates are calendar dates `YYYY-MM-DD`; local wall-clock `HH:mm` times with Asia/Dhaka metadata; never converted to UTC instants. UTC only for audit timestamps. | ADR-006, `AGENTS.md` §3.6 |
| Booking reference | `RTB-YYYYMMDD-XXXXXX`, unique index + bounded retry. | ADR-007 |
| API contract | REST, plural nouns; success `{ data, meta }`; errors `{ error: { code, message, details? } }`; validation → `422 VALIDATION_FAILED`; no stack traces; ObjectIds never public. | `api-specification.md`, `openapi.yaml`, `AGENTS.md` §3.6 |
| Scale/integrations | Single process; no cache, queue, email or external integrations in v1. | ADR-008 |
| Testing | Vitest (services), Supertest (API against exported `app.ts`), React Testing Library (flows). One runner only; isolated test DB. | `AGENTS.md` §6, `development-roadmap.md` §6 |

---

## 3. Completed work

- **All planning documents** listed in `docs/README.md`: PRD v1.1, scope, user
  flows, architecture, database design, API specification + OpenAPI, UI/UX plan,
  security analysis (draft), roadmap, traceability, backlog, ADR-001…ADR-008.
- **ADR-005 revision** propagated across all affected docs and both manifests:
  `mongoose`/`zod` removed; `mongodb@6.10.0` / `express-validator@7.2.0` recorded
  as exact **provisional** versions; validation errors normalized to the existing
  422 envelope. Owner approvals recorded in ADR-005 and `api-specification.md`.
- **Repository skeleton only** (config files, no code): root `.gitignore`;
  `client/` package.json, tsconfig, next.config.mjs, postcss/tailwind configs,
  ESLint/Prettier/Vitest configs, `.env.example`, and `.gitkeep` placeholders in
  `src/app`, `src/components`, `src/api`; `server/` package.json, tsconfig,
  ESLint/Prettier/Vitest configs, `.env.example`, and `.gitkeep` placeholders in
  `scripts/`, `src/config`, `src/db`, `src/models`, `src/middlewares`, `src/modules`.
- All JSON config files parse successfully.

---

## 4. Pending work

All implementation tasks T-01…T-48 remain open (see `implementation-backlog.md`
for definitions and dependencies). By phase:

- **SP-0 / E-01 (foundation):** T-01 doc gaps; T-02 Git init + install + lockfiles
  + version verification; T-03 env config; T-04 local replica set; T-05 seed
  script; T-06 test harness.
- **SP-1…SP-5:** domain/repositories, public API, auth/security, booking
  transaction, management API, frontend flows (T-07…T-42).
- **SP-6:** full suite, security evidence, doc sync, backup dry run, release
  checklist (T-43…T-48).
- **Documentation gaps:** `docs/data-model.md` and `docs/testing.md` do not exist;
  `getting-started.md` is partial (install/run/test sections TBD); the approved
  `GET /api/health` contract is not yet written into `api-specification.md` /
  `openapi.yaml` and not implemented; stale wording remains in `AGENTS.md` /
  `docs/README.md` / security doc (exactly what T-01 covers).
- **Security doc** is draft v0.4 (all SEC decisions accepted) — formal
  finalization is T-46.

---

## 5. Unresolved decisions and known issues

| Item | Status / handling |
| --- | --- |
| UD-07 — extra search/detail fields beyond FR-05/FR-06 | **Open.** Planning uses the documented minimum; additions would change T-20/T-37/T-42. Ask before adding fields. |
| Exact Node/MongoDB versions | Not pinned/verified; provisional pins in manifests are for T-02 install-time verification. |
| No Git repository, no lockfiles | `git init` and installs are T-02. `.gitignore` already exists and must be in place first. |
| Accepted security risks | SEC-01 (email enumeration), SEC-02 (custom CSP deferred — `helmet` defaults apply), SEC-04 (duplicate different-seat bookings). Recorded as accepted in `security-and-risk-analysis.md` §10; do not "fix" silently. |
| Deployment controls (CC-17 HTTPS / `Secure` cookie) | Explicitly deferred to deployment time; no hosting work in v1. |
| Config deviations flagged during skeleton setup | `.eslintrc.json` with ESLint 8 (not ESLint 9 flat config) and `next.config.mjs` (not `.ts`) were chosen for tool compatibility; owner has not objected. Raise before switching tools. |
| `api-contract.md` | Superseded by `api-specification.md` + `openapi.yaml`; do not create a third contract. |
| Test DB isolation | Must never use the dev/prod database; harness is T-06. |

---

## 6. Exact next task and its dependencies

**Next task: T-01 — "Close documentation gaps"** (`implementation-backlog.md`,
E-01; sprint SP-0; P0/M; **no dependencies**).

Scope: create implementation-facing `docs/data-model.md` (native-driver
collection/index definitions, TypeScript document types, `express-validator`
chains — **not** Mongoose schemas) and `docs/testing.md`; complete stale setup
references; add the approved `GET /api/health` contract amendment; fix wording in
`AGENTS.md`, `docs/README.md` and the security doc. Completion criteria: docs
exist and match decisions; **no approved decision changes**.

Then, gated on T-01: **T-02 — create the two packages' installed state**
(`git init`, add `.gitignore` first, verify/pin versions, install, generate
lockfiles). T-03/T-04/T-05/T-06 follow T-02, and booking work must not begin
before the replica set and unique reservation index exist (AC-08).

**Do not start T-02 without explicit owner approval to install packages.**

---

## 7. Constraints every agent must follow

1. **Docs-first and same-change.** Spec in `docs/` before non-trivial code; docs
   updated in the same change. New documents linked from `docs/README.md`.
   `AGENTS.md` wins on conflict with any other doc.
2. **No unilateral decisions.** Scope changes, new dependencies, API/data-model/
   security changes and framework/driver switches need an ADR and explicit owner
   approval. Ask rather than guess.
3. **Do not install, initialize frameworks or implement features yet** beyond the
   approved skeleton. No packages, no lockfiles, no app code, no business logic.
4. **No dependencies without justification** (problem, why stdlib/existing deps
   fail, footprint, reuse). One tool per job; prefer boring technology; delete
   dead code.
5. **Layered server structure** (`config/`, `modules/<feature>/` with routes,
   controller, service, repository, types; `middlewares/`, `models/`, `db/`,
   `app.ts`, `server.ts`). Business rules in services; DB access only in
   repositories; `app.ts` exports the app, only `server.ts` calls `listen()`.
6. **Native driver + `express-validator` only.** No Mongoose, no Zod, no ODM,
   no hand-written validation layer. Never spread user objects into DB filters;
   use explicit allow-lists on inserts/updates.
7. **Security is not deferred.** Validate at the boundary; auth and authorization
   are separate checks with server-side ownership enforcement; never trust
   client-supplied fare/status/owner; secrets only via env vars (`.env.example`
   has keys only); centralized errors with generic messages; rate limits on auth
   and booking creation.
8. **Date model:** Asia/Dhaka calendar dates and local times; audit timestamps in
   UTC but never used to derive journey dates. No new date library beyond Luxon.
9. **Testing:** only Vitest + Supertest + RTL; deterministic, isolated, no
   skipped/only/flaky tests; no external network calls.
10. **Keep documents useful, not ceremonial** — short, concrete, example-driven;
    reference the PRD/ADRs/roadmap instead of copying them. Never invent setup
    commands in `getting-started.md` before they are verified and approved.
11. **Environment note:** workspace is Windows (`C:\Users\mahfu\Desktop\MERN\
    Programming Hero\railway_ticket_booking_system`); the directory is not a Git
    repository yet. Use the approved temporary path for scratch files if needed.
