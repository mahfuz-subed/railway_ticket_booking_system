# AGENTS.md — Railway Ticket Booking System

> This is the governing document for this repository. Any agent, contractor, or
> team member working here must read it fully before making changes. When this
> document conflicts with a stale README, tutorial, or personal preference,
> **this document wins** until it is formally amended.

---

## 1. Project purpose and goals

### Purpose
Build a full-stack web application that lets passengers search trains, check
seat availability, book tickets, and view or cancel their bookings.

### Goals (v1 — core booking only)
1. A passenger can register, log in, and log out securely.
2. A passenger can browse trains/routes and see available seats for a journey.
3. A passenger can create a booking for one or more seats, with the system
   enforcing that the same seat is never sold twice for the same journey.
4. A passenger can list their own bookings and cancel an eligible booking.

### Explicitly out of scope for v1
- Payment processing (real or simulated), refunds, and financial ledgers.
- Admin/back-office tools for managing trains, routes, and schedules.
- Notifications (email/SMS/push), seat maps with visual selection, waitlists,
  reports, and internationalization.
- Mobile native apps.

Anything outside this list requires a written scope change in `docs/` and my
explicit approval **before** code is written.

### Definition of done
A feature is done only when: the relevant doc is updated, code is written,
automated tests pass, security expectations in §5 are met, and no unnecessary
dependency was added.

---

## 2. Agreed technology stack

This stack was agreed at project kickoff. Do not substitute alternatives
without an approved Architecture Decision Record (ADR).

| Layer | Technology |
| --- | --- |
| Frontend framework | **Next.js** (App Router, TypeScript) |
| Styling | **Tailwind CSS** |
| Backend runtime | **Node.js** |
| API framework | **Express** |
| Language | **TypeScript** (both `client/` and `server/`) |
| Database | **MongoDB** |
| API style | **REST** over HTTP/JSON |
| Authentication | **JWT** (stateless) |
| Unit/integration tests | **Vitest** |
| API tests | **Supertest** |
| Component tests | **React Testing Library** |

### Version policy
- Pin exact versions in each `package.json`; no floating `latest` tags.
- Record the chosen major versions in `docs/decisions/` when dependencies are
  first introduced.
- Node LTS only. Use the same Node major version locally, in CI, and in any
  deployment configuration.

### Current state of the repository
**Implementation is in progress (synced 2026-12-05).** Both packages are
scaffolded with lockfiles and installed dependencies. The client has the app
shell, login/register pages and an admin dashboard with a user-count role table;
the server has Better Auth, train/availability/payments routes and the
`/api/v1/admin/users/role` and `/api/v1/admin/users` endpoints. Most v1
features are still unimplemented.
The stack table above records the decisions in force.

---

## 3. Architecture and coding conventions

### 3.1 Repository layout (agreed)

```
/
├── AGENTS.md              # this document
├── docs/                  # all project documentation (see §4)
├── client/                # Next.js frontend (TypeScript + Tailwind)
└── server/                # Express REST API (TypeScript)
```

- Two independent packages, each with its own `package.json`, lockfile, and
  config. One root-level command per package (dev/build/test), documented in
  `docs/getting-started.md` once setup exists.
- Do not add workspace/monorepo tooling (npm workspaces, pnpm, Turborepo,
  Nx) unless approved by ADR. Two folders are sufficient for this project.
- No cross-package source imports. `client/` talks to `server/` only over HTTP.

### 3.2 Explicit decision: Next.js + separate Express API

Next.js can host server-side logic, but this project deliberately keeps the
API in a standalone Express service.

| Trade-off | Notes |
| --- | --- |
| Benefit | Backend is framework-agnostic, independently deployable and testable; REST contract is explicit; avoids coupling business logic to Next.js lifecycle. |
| Cost | Two processes and two builds in development; CORS and API URL configuration must be handled; no automatic type sharing across the network boundary. |
| Mitigation | Keep a single shared, hand-maintained API contract in `docs/api-contract.md` and validate responses at the client boundary. |

Do not silently move API logic into Next.js route handlers or Server Actions.
Changing this boundary requires an ADR and my approval.

### 3.3 Server architecture

Use a simple layered structure inside `server/`:

```
server/src/
├── config/      # environment parsing, constants (no secrets)
├── modules/     # feature modules: auth, trains, bookings, users
│   └── <feature>/
│       ├── <feature>.routes.ts    # HTTP routing only
│       ├── <feature>.controller.ts# request/response mapping
│       ├── <feature>.service.ts   # business rules (the core logic)
│       ├── <feature>.repository.ts# database access
│       └── <feature>.types.ts     # feature types/DTOs
├── middlewares/ # auth, validation, error handling
├── models/      # typed document interfaces + index definitions (no ODM)
├── db/          # connection setup
└── app.ts       # Express app factory (no listen() here)
```

**As implemented (2026-12-05):** current feature modules use four files —
`<feature>.model.ts` (collection plus document types), `<feature>.service.ts`
(business rules and collection access), `<feature>.controller.ts` and
`<feature>.routes.ts`. The `repository.ts` / `types.ts` split above remains the
planned ceiling, not the shape of the modules in this repository.

- `app.ts` exports the app so Supertest can test it without opening a port.
  Only `server.ts` calls `listen()`.
- Business rules live in services. Routes and controllers must not contain
  domain logic; repositories must not contain business rules.
- Each feature owns its files. Do not create generic `utils/`, `helpers/`, or
  `common/` dumping grounds until a concrete, repeated need is documented.

### 3.4 Client architecture

- Next.js App Router; keep components small and colocated with the route or
  feature that uses them.
- Keep data fetching in a dedicated API client module per feature, not inside
  JSX components. Components render data; they do not build URLs or parse raw
  responses inline.
- Server Components are fine for static shells. Any component that reads
  client state or calls the API from the browser is explicitly a Client
  Component (`"use client"`).
- Tailwind: use utility classes in markup. Extract a repeated pattern into a
  component, not into a global CSS class, unless the repetition is documented.
  No inline `style` objects for values Tailwind can express.

### 3.5 Naming and style

- Files: `kebab-case.ts` / `kebab-case.tsx`. Feature directories: lowercase
  singular (`booking/`, not `bookings/` or `Booking/`).
- Types/interfaces: `PascalCase`. Variables/functions: `camelCase`. Constants:
  `UPPER_SNAKE_CASE`. Booleans read as `isX`, `hasX`, `canX`.
- No default exports except where a framework requires them (Next.js pages,
  layouts). Use named exports elsewhere.
- TypeScript `strict: true` on both sides. No `any`; use `unknown` plus a
  narrowing guard. No non-null assertions (`!`) without a comment explaining
  why they are provably safe. No `@ts-ignore`; prefer `@ts-expect-error` with
  a reason, and only with a linked issue/doc.
- No commented-out code. No `console.log` in committed code — use a small
  structured logger on the server; the client must not log user data.
- Format once, with one tool, configured in the repo. Formatting is not a
  subject for debate in code review.

### 3.6 API conventions

- REST resource URLs, plural nouns: `GET /api/trains`, `POST /api/bookings`,
  `GET /api/bookings/:id`, `PATCH /api/bookings/:id/cancel`.
- HTTP verbs carry meaning: `GET` is safe/idempotent, `PUT` replaces, `PATCH`
  partially updates, `POST` creates or triggers an action.
- Success bodies are objects, never bare arrays or scalars. Example shape:
  `{ "data": ..., "meta": { ... } }`. Error bodies:
  `{ "error": { "code": "...", "message": "..." } }` with no stack traces.
- Validate every request at the boundary (body, params, query) before it
  reaches a service. Unknown query fields are ignored, not trusted.
- All timestamps are ISO-8601 UTC strings on the wire; store UTC in MongoDB.
- **Approved amendment for railway schedules (2026-11-30):** Journey dates and train schedule times use Asia/Dhaka (UTC+06:00) regardless of server or browser timezone. A journey date is a calendar date (e.g. `2026-12-10`) stored and queried as a date value — never converted to a UTC instant — so it cannot shift by a day. Departure/arrival times are local wall-clock times with an explicit offset and are not converted to UTC for display, search, or availability queries. Audit timestamps (e.g. `createdAt`) may remain UTC instants but must never be used to derive a journey date. This supersedes the UTC-only rule above for schedule data. The exact wire format and date library remain open until an ADR is written (see `docs/PRD.md`, UD-10).
- Return the correct status codes: `200`, `201` with `Location`, `204`,
  `400`, `401`, `403`, `404`, `409` (conflicts such as double-booking),
  `422` (validation), `500` only for genuine faults.
- The API contract is documented in `docs/api-contract.md` and updated in the
  same change as the endpoint.

### 3.7 Data and concurrency

- All database access goes through the repository layer. No database client
  calls in controllers/components.
- Seat assignment and booking creation must be atomic. Use a database-level
  uniqueness constraint (e.g., a unique index on `{ trainId, journeyDate,
  seatId }` or an equivalent transaction) so the database — not application
  hope — prevents double-booking. Document the chosen mechanism in an ADR.
- Never trust client-supplied price, seat status, or user identity. Derive them
  server-side.
- Schema migrations/changes are documented in `docs/data-model.md` before
  being applied.

### 3.8 Configuration

- All environment-specific values come from environment variables, parsed and
  validated once at startup in `server/src/config/`.
- Commit a `.env.example` with keys and no real values. Never commit `.env`,
  credentials, tokens, or connection strings.
- The client only receives public values (e.g., `NEXT_PUBLIC_API_URL`). Secrets
  must never be exposed to the browser.

---

## 4. Documentation-first development rules

1. **Docs precede code for any non-trivial change.** A feature, schema change,
   new endpoint, or dependency addition must have a short written spec in
   `docs/` before implementation begins. "Non-trivial" means anything that
   changes an API contract, data model, security behavior, or user flow.
2. **Same-change updates.** Documentation is updated in the same change as the
   code it describes. A PR with a new endpoint but no contract update is
   incomplete.
3. **ADRs for architectural decisions.** Use `docs/decisions/ADR-NNN-title.md`
   (numbered sequentially) for decisions with lasting consequences: database
   choice, auth transport, concurrency strategy, deployment shape, adding a
   dependency that affects the architecture. An ADR records context, options,
   decision, trade-offs, and consequences — briefly.
4. **No undocumented magic.** If a rule, script, or convention is not in
   `docs/`, it does not exist. Add it there first.
5. **Living index.** `docs/README.md` is the table of contents. New documents
   are linked there immediately.
6. **Stale docs are bugs.** When you find a contradiction between docs and
   code, fix the docs as part of the work, or flag it explicitly — do not
   silently follow one and ignore the other.
7. **Keep it useful, not ceremonial.** Documents should be short, concrete,
   and example-driven. Do not generate filler docs to satisfy a rule.

### Planned documents (create as work begins, not all at once)
- `docs/getting-started.md` — prerequisites, setup, run, test commands.
- `docs/api-contract.md` — endpoints, request/response shapes, error codes.
- `docs/data-model.md` — collections, indexes, invariants.
- `docs/decisions/` — ADRs, including the ones listed in §8.
- `docs/testing.md` — test strategy and commands.

---

## 5. Security expectations

Security is not a v1 "later" item. Every change must satisfy these:

- **Passwords:** hash with a dedicated password hashing algorithm (e.g.,
  bcrypt/argon2 via a vetted library). Never store plaintext, never log them,
  never return them in any response.
- **JWT:** sign with a strong secret from the environment, set a short expiry,
  validate signature and expiry on every protected route. Prefer an httpOnly,
  `Secure`, `SameSite` cookie for browser auth; if a Bearer token is used
  instead, document the XSS trade-off in an ADR. Never store tokens in
  `localStorage` without an approved ADR.
- **Authorization:** authentication and authorization are separate checks.
  A passenger may only read/cancel their own bookings. Enforce ownership on
  the server for every request; hiding a button in the UI is not access
  control.
- **Input validation:** validate and constrain every input at the boundary.
  Use typed native-driver queries only; no string-built queries. Guard
  against NoSQL injection (e.g., `$`-prefixed operator objects in user input).
- **Secrets:** no secrets in source, tests, docs, or commit history. Rotate
  anything accidentally committed and report it immediately.
- **Error handling:** centralized error middleware; generic client-facing
  messages, detailed internal logs. Never leak stack traces, DB details, or
  user data in responses.
- **Transport and headers:** HTTPS in any deployed environment; set basic
  security headers and a sane CORS allowlist (no wildcard with credentials).
- **Rate limiting:** apply to authentication and booking creation endpoints to
  limit abuse.
- **Dependencies:** audit when adding packages and periodically thereafter;
  do not ship known-vulnerable versions.
- **Least privilege:** the database account used by the app has only the
  permissions it needs.
- **Never** use security-through-obscurity, homegrown crypto, or ad-hoc
  session hacks. If unsure, write an ADR and ask.

---

## 6. Testing expectations

- **Tools:** Vitest for unit tests, Supertest for API integration tests,
  React Testing Library for component behavior. Do not mix in a second test
  runner without approval.
- **What must be tested:**
  - Business rules in services (especially seat availability and double-booking
    prevention) — unit tests.
  - Every endpoint's happy path and key failure paths — Supertest against the
    Express app, using a test database that is never the development or
    production database.
  - User-facing booking flows and validation feedback — RTL, testing behavior
    rather than implementation details.
- **Quality bar:** tests are deterministic, isolated, and independent of
  execution order. No network calls to external services; stub at the boundary.
  No `it.skip`, `.only`, or flaky sleeps in committed code.
- **Naming:** tests describe observable behavior (`rejects a booking when the
  seat is already taken`), not implementation details.
- **Coverage:** meaningful coverage of critical paths is expected; a coverage
  percentage is a signal, not a goal. Do not write assertion-free tests to
  inflate it.
- Tests run in CI on every change. A change that breaks tests is not done.

---

## 7. Rules against unnecessary dependencies and overengineering

1. **YAGNI.** Build what v1 requires. No speculative hooks, plugin systems,
   feature flags, or abstractions for hypothetical future needs.
2. **No dependency without justification.** Before adding any package, state in
   the change description: what problem it solves, why the standard library or
   an existing dependency cannot solve it, its maintenance/traffic footprint,
   and whether it is already used elsewhere. Prefer small, well-maintained
   packages with TypeScript types.
3. **One tool per job.** Do not add a second date library, HTTP client, schema
   validator, test runner, or CSS framework because it is familiar. Consolidate,
   do not accumulate.
4. **Three similar lines are better than a premature abstraction.** Introduce
   an abstraction only after a real third use case, documented in the change.
5. **No boilerplate scaffolding for its own sake.** Don't generate dozens of
   empty files, config layers, or "clean architecture" directories that the
   domain does not need. The layered structure in §3.3 is the agreed ceiling
   for v1.
6. **No framework/driver switching for convenience.** Changing the database
   driver, validation or testing libraries is an architectural decision
   requiring an ADR and my approval.
7. **Delete dead code.** Unused files, types, and dependencies are removed,
   not left "just in case."
8. **Prefer boring technology.** Novel patterns are a cost, not a virtue, in a
   booking system where correctness matters more than cleverness.

---

## 8. Decision log (agreed so far)

| # | Decision | Trade-off / note |
| --- | --- | --- |
| 1 | Next.js frontend + standalone Express REST API | Independent, testable backend; cost is two processes plus CORS/config. Do not move API logic into Next.js without an ADR. |
| 2 | Two folders (`client/`, `server/`), no monorepo tooling | Simplicity; cost is no shared code across packages and two installs. |
| 3 | TypeScript strict on both sides | Type safety and refactorability; cost is a little more setup/verbosity. |
| 4 | MongoDB | Flexible schema; cost is that invariants (seat uniqueness) must be enforced explicitly with indexes/transactions. |
| 5 | REST + JWT | Stateless and simple; cost is token revocation being harder than sessions — document the chosen mitigation (short expiry, httpOnly cookie) in an ADR. |
| 6 | Vitest + Supertest + RTL | Fast, modern, single runner; cost is less tutorial material than Jest. |
| 7 | v1 = core booking only, no payments/admin | Keeps scope and security surface manageable; features in §1 require a scope change before work begins. |
| 8 | Asia/Dhaka schedule time with calendar journey dates (approved 2026-11-30, from PRD D-08) | Prevents journey dates shifting a day through UTC conversion; cost is a dual time model (calendar/schedule-local dates vs UTC audit instants) and a required ADR for the exact wire format. See §3.6 and `docs/PRD.md` §6.3, UD-10. |
| 9 | Keep `client/` + `server/` layered modules; no modular-monolith restructuring (ADR-002, approved 2026-11-30) | Simplicity and continuity; cost is no shared code across packages. |
| 10 | JWT httpOnly cookie + `tokenVersion` revocation + `SameSite`/Origin CSRF check + built-in `scrypt` (ADR-003) | Server-side logout invalidation; cost is coarse (all-session) revocation. `helmet` and `express-rate-limit` approved. |
| 11 | Unique seat-reservation index **and** MongoDB transaction (ADR-004) | Guarantees no double-booking and all-or-nothing multi-seat booking; cost is a required single-node replica set locally. |
| 12 | Native MongoDB driver + `express-validator` (ADR-005 revised 2026-12-01; Mongoose + Zod rejected) | Direct driver control and Express-native validation; cost is explicit TypeScript document types and index rules instead of ODM schemas. |
| 13 | `YYYY-MM-DD` journey dates + local `HH:mm` times with Asia/Dhaka metadata; Luxon (ADR-006) | No date shifting; cost is a dual time model and one approved dependency. |
| 14 | Booking reference `RTB-YYYYMMDD-XXXXXX` with unique index + bounded retry (ADR-007) | Human-readable and collision-safe; no new dependency. |
| 15 | Single-process, no cache/queue/external integrations in v1 (ADR-008) | Avoids overengineering; future phases need new ADRs and PRD amendments. |
| 16 | Current server modules use four files: `model`, `service`, `controller`, `routes` (owner instruction 2026-12-05) | Matches the existing `payments`/`train` modules; the `repository`/`types` split in §3.3 and ADR-002 remains unimplemented. |

---

## 9. Working agreement

- Do not implement features in this repository until the relevant docs exist
  and the decisions above are confirmed. At kickoff, only `AGENTS.md` and
  `docs/` existed; both packages are now scaffolded (see §1).
- Ask when requirements are unclear. Do not guess on scope, API shape, data
  model, or security behavior.
- Never make a major architectural decision unilaterally: explain the
  trade-offs, propose options, and get explicit approval first.
- Keep changes focused and reviewable. Each change should be explainable in
  one paragraph referencing its doc.

---

## Incremental Development Rules

I am a beginner learning full-stack development. Code must
remain understandable and reviewable.

Follow these rules strictly:

1. Work on ONE small operation at a time.
2. Never implement multiple operations in one response.
3. Before each operation:
   - Explain what will be done and why.
   - Identify the files that will be created or modified.
   - Show a short implementation plan.
4. Wait for my explicit approval before making changes.
5. After implementation:
   - List changed files.
   - Explain important code and decisions in simple language.
   - Explain any new concepts or unfamiliar syntax.
   - Run relevant checks.
   - Report verification results.
6. Stop and wait for my review before starting another operation.
7. Never automatically continue to the next operation.
8. Do not generate large bundles of code or unnecessary abstractions.
9. Prefer simple, readable, maintainable solutions over clever code.
10. Do not skip steps, even if they seem straightforward.

## Learning Rules

- Explain concepts before using unfamiliar patterns.
- Avoid unnecessary one-liners and overly compressed code.
- Do not introduce unfamiliar libraries without explaining their purpose.
- Follow the existing project architecture.
- Do not modify unrelated files.
- If requirements are unclear, ask before proceeding.

## Approval Protocol

Use this cycle:

PLAN → WAIT FOR APPROVAL → IMPLEMENT ONE OPERATION
→ EXPLAIN → VERIFY → WAIT FOR NEXT APPROVAL

My approval applies only to the current operation.
Never interpret it as permission to complete the entire feature.
