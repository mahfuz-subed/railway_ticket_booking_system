# Architecture — Railway Ticket Booking System

> **Status: FINAL — approved 2026-11-30. No implementation.**
> **Revision 2026-12-01:** ADR-005 revised — native MongoDB driver +
> `express-validator`; Mongoose and Zod removed.
> Derived from `PRD.md` v1.1 (FINAL), `project-scope.md` v0.3,
> `user-flows.md` v0.3 and `../AGENTS.md`. All technical decisions are recorded
> as ADRs in `adr/` and were approved on 2026-11-30.

**Version:** 1.0 (final) · **Date:** 2026-11-30

---

## 1. Context and constraints

- v1 is a **local demo** (C-04): a few dozen seeded trains, low concurrency, no SLA.
- Guest read access; passenger write access; no payment and no admin role (BR-11, C-01, C-02).
- Correctness requirement: never double-book a seat; database-level guarantee mandatory (NFR-01, D-06).
- Stack and layout are fixed by `AGENTS.md`: Next.js + Tailwind, Node/Express/TypeScript, MongoDB, REST + JWT, Vitest/Supertest/RTL; two packages `client/` and `server/`.
- Blocking decisions (UD-01/02/06/08/10/11) must be approved via ADRs before any code is written (`project-scope.md` §5.3).

**Interpretation confirmed:** per your note *"Modular monolith structure (ignore it, keep what I gave u before)"*, we do **not** introduce a modular-monolith restructuring; we retain the `client/` + `server/` structure and layered server modules already documented in `AGENTS.md` §3.3 (ADR-002).

---

## 2. Architectural principles

1. **Rules live on the server.** Clients never compute fares, availability, or authorization.
2. **The database enforces invariants.** Uniqueness/concurrency is not left to application hope (NFR-01).
3. **Boring, small structure.** Two packages, feature modules, no speculative layers, queues, caches, or adapters (AGENTS §7).
4. **Explicit HTTP boundary.** The client talks to the API only over REST/JSON; no source sharing between packages.
5. **Documentation first.** Contracts and data model are written before code (NFR-07).

---

## 3. System shape

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        UI["Next.js App Router UI<br/>Tailwind + Client Components"]
        APIClient["Feature API clients<br/>client/src/api/*"]
        Draft["Client draft state<br/>selection + form data (FR-16, FR-20)"]
        UI --> APIClient
        Draft --> UI
    end

    subgraph Server["server/ — Express REST API"]
        MW["Middlewares<br/>validate • auth • ownership • errors • rate limit"]
        subgraph Modules["Feature modules"]
            AUTH["auth"]
            USER["user"]
            TRAIN["train / schedule"]
            SEAT["seat / availability"]
            BOOK["booking"]
        end
        KERNEL["Shared kernel<br/>config • db • errors • validation"]
        REPO["Repositories<br/>data access only"]
    end

    DB[("MongoDB")]
    SEED["Developer seed script"]

    APIClient -- "REST / JSON over HTTPS<br/>JWT in httpOnly cookie" --> MW
    MW --> AUTH
    MW --> BOOK
    AUTH --> USER
    BOOK --> TRAIN
    BOOK --> SEAT
    AUTH --> REPO
    USER --> REPO
    TRAIN --> REPO
    SEAT --> REPO
    BOOK --> REPO
    KERNEL -.-> MW
    REPO --> DB
    SEED --> DB
```

**Request lifecycle:** browser → Next.js UI → feature API client → Express middleware chain → controller → service (business rules) → repository → MongoDB → structured JSON response.

---

## 4. Frontend and backend responsibilities

| Concern | Frontend (`client/`) | Backend (`server/`) |
| --- | --- | --- |
| Presentation | App Router pages, Tailwind, responsive layout, numbered seat list (AMB-02), helpful validation/empty states (FR-17), BDT formatting (FR-19). | None. |
| Data fetching | Per-feature API client modules call Express over HTTP. No inline URL building in components. | Exposes REST endpoints; no HTML rendering. |
| Business rules | **None.** Does not calculate fares, availability, ownership, or seat validity. | Owns all rules: BR-01…BR-20 in services. |
| Authentication | Stores no token in JS; sends cookies via `credentials: 'include'`; redirects to login on `401` with preserved form data (FR-20). | Issues/validates JWT in httpOnly cookie; enforces logout revocation (D-04); checks ownership (BR-07). |
| Selection continuity (FR-16) | Keeps a small client-side draft (train, date, class, seats, return URL) in `sessionStorage`; clears it after a successful booking. | No server-side draft in v1 (YAGNI). |
| Validation | Shows server errors next to fields; basic client-side checks for responsiveness. | Authoritative validation at every request boundary (FR-13, AC-13). |
| Inventory management | None. | Seed script only (FR-14); API is read-only for inventory (BR-12). |

**ADR-002 (accepted):** public read data is fetched by client components through API client modules. Server Components may render static shells, but no data proxying via Next.js route handlers. This keeps a single HTTP contract and avoids two ways to fetch the same data.

---

## 5. Structure — retained from the agreed design

Planned layout (nothing created yet):

```
/
├── AGENTS.md
├── docs/                     # PRD, scope, flows, architecture, adr/, api-contract, data-model
├── client/                   # Next.js App Router + TypeScript + Tailwind
│   └── src/
│       ├── app/              # routes and layouts
│       ├── components/       # UI components
│       └── api/              # one API client module per feature
└── server/                   # Node + Express + TypeScript
    ├── scripts/seed.ts       # developer-run inventory seed (FR-14)
    └── src/
        ├── config/           # env parsing, constants
        ├── modules/          # auth, user, train, seat, booking
        │   └── <feature>/    # routes / controller / service / repository / types
        ├── middlewares/      # validation, auth, ownership, errors, rate limit
        ├── db/               # connection setup
        ├── app.ts            # Express app factory (exported; no listen)
        └── server.ts         # only file that calls listen()
```

- Two independent packages with their own `package.json` and lockfile; **no** npm workspaces, pnpm, Turborepo or Nx (ADR-002).
- No cross-package source imports; no shared code directory between `client/` and `server/`.
- No extra "modular monolith" wrapper, shared kernel package, or domain layer beyond the agreed per-feature folders.

---

## 6. Module boundaries

| Module | Owns | May depend on | Must not do |
| --- | --- | --- | --- |
| `auth` | Registration/login/logout endpoints, JWT cookie, token revocation state, password hashing. | `user` service, shared kernel. | Read or write bookings; know seat rules. |
| `user` | User records, email uniqueness, password policy (BR-06). | Shared kernel only. | Issue tokens; know HTTP details. |
| `train` | Train, stop/schedule and fare reads; seed writes to inventory. | Shared kernel, repository. | Touch bookings or availability. |
| `seat` | Seat inventory reads and availability computation (BR-01/BR-03). | Shared kernel, repository. | Write bookings or reservations. |
| `booking` | Booking records, atomic seat reservation, reference generation, cancellation (FR-08/09/12/15/18). | Read-only calls to `train` and `seat` services; shared kernel; own repository. | Import another module's repository or controller; recompute fares from client input. |
| Shared kernel | Env config, DB connection, error types, validation helpers, auth/ownership middleware. | — | Contain business rules or become a `utils/` dump. |

**Dependency direction:** `routes → controller → service → repository → database`. Cross-module communication happens only through a module's **service** API, never its repository. This is the agreed ceiling for v1; do not add ports/adapters or an application layer.

---

## 7. REST API communication

### 7.1 Approved endpoints (document fully in `api-contract.md` before implementation)

| Method | Path | Auth | Purpose | Requirement |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create account | FR-01 |
| POST | `/api/auth/login` | Public | Set JWT httpOnly cookie | FR-02 |
| POST | `/api/auth/logout` | Passenger | Invalidate token server-side | FR-03 |
| GET | `/api/trains?origin=&destination=&date=` | Public | Search (FR-17 validation/empty states) | FR-04, FR-05 |
| GET | `/api/trains/:id` | Public | Ordered stops/schedule | FR-06 |
| GET | `/api/trains/:id/availability?date=&class=` | Public | Numbered seat availability | FR-07 |
| POST | `/api/bookings` | Passenger | Atomic booking + reference | FR-08, FR-09, FR-15 |
| GET | `/api/bookings` | Passenger | Own bookings only | FR-10 |
| GET | `/api/bookings/:id` | Passenger | Own booking detail; ownership enforced | FR-11 |
| PATCH | `/api/bookings/:id/cancel` | Passenger | All-or-nothing cancellation; graceful repeat rejection | FR-12, FR-18 |

No payment, admin, or inventory-mutation endpoints exist in v1.

### 7.2 Conventions
- JSON only, `/api` prefix, plural resource nouns, verbs carry meaning (AGENTS §3.6).
- Success envelope `{ "data": ..., "meta": { ... } }`; errors `{ "error": { "code": "...", "message": "..." } }` with no stack traces.
- Status codes: `200`, `201` with reference, `204`, `400`, `401`, `403`, `404`, `409` (seat conflict / duplicate email / repeat cancel), `422` (validation), `500` (faults only).
- CORS allowlist for the client origin; credentials allowed for that origin only.
- Expired or revoked token → `401`; client redirects to login with preserved form data (FR-20).

---

## 8. Authentication and external integrations

**Authentication (ADR-003, accepted):** JWT in an httpOnly cookie (`Secure` in production, `SameSite=Lax`, explicit path, bounded lifetime). Server-side revocation via a per-user `tokenVersion` included in the JWT claim and incremented on logout; this invalidates all of a user's tokens, which is acceptable at demo scale and avoids a denylist collection. Passwords hashed with a dedicated algorithm (built-in `crypto.scrypt` recommended to avoid a dependency; bcrypt is the alternative). State-changing requests protected by `SameSite=Lax` plus an Origin/Referer check; a full CSRF-token scheme is not proposed for v1. Rate limiting on register/login/booking endpoints; basic security headers.

**External integrations:** **none in v1.** No payment gateway, email/SMS, map/geocoding, third-party login, or analytics. Fares are seeded numbers formatted in BDT (FR-19); no currency conversion. Phase 3 (payments) and Phase 5 (notifications) will introduce integrations only after separate ADRs and PRD amendments — no adapters or abstractions are built now (YAGNI).

---

## 9. Persistence sketch

Detailed schema belongs in `data-model.md` (planned). High-level shape:

- `users` — email (unique), password hash, `tokenVersion`.
- `trains` — identity, fare per class, embedded ordered stops with local times.
- `seats` — train/class/number; read-only inventory.
- `bookings` — owner, train, journey date (calendar date), class, seat numbers, status (`confirmed`/`cancelled`), fare snapshot, reference (unique), audit timestamps.
- `seat_reservations` — one document per reserved seat with `(trainId, journeyDate, seatId)` unique; deleted on cancellation to release seats (ADR-004, accepted).

Indexes: unique on `users.email`, unique on `bookings.reference`, unique on `seat_reservations.(trainId, journeyDate, seatId)`, plus an index supporting train search by origin/destination/date.

---

## 10. Scalability and maintainability

- **Scale posture:** one Express process, one MongoDB instance, no cache, no queue, no microservices. Vertical scaling is the only v1 path. The API is effectively stateless except revocation state in MongoDB, so multiple instances are theoretically possible later without redesign.
- **Correctness under load:** DB-level uniqueness + transaction prevent double-booking; `409` conflicts are expected outcomes, not errors to hide (AC-08).
- **Maintainability:** TypeScript strict, small services, feature-owned files, one test stack, docs updated in the same change, no unapproved dependencies, no dead code.
- **Test seams:** exported Express app for Supertest; services unit-testable without HTTP; repositories isolated from business rules; tests fix Asia/Dhaka timezone (NFR-10/11).

---

## 11. Architectural trade-offs and recommendations

| # | Decision | Recommendation | Alternative | Trade-off | ADR |
| --- | --- | --- | --- | --- | --- |
| 1 | API boundary | Separate Express REST API + Next.js UI | Next.js route handlers only | Independent/testable backend; cost = two processes, CORS, no shared types | ADR-001 (accepted) |
| 2 | Repo structure / modular monolith | Keep agreed `client/` + `server/` layered modules; ignore modular-monolith restructuring | Modular monolith with shared packages / monorepo tooling | Simplicity and familiarity; cost = no shared code, two installs | ADR-002 |
| 3 | Auth transport & revocation | JWT httpOnly cookie + `tokenVersion` revocation + Origin check | Bearer/localStorage; denylist; CSRF tokens | Simple and testable; coarse revocation (all sessions) | ADR-003 |
| 4 | Double-booking prevention | Unique reservation index **and** MongoDB transaction | Unique index only; transaction only; app locks | Strong guarantee; requires local replica set for transactions | ADR-004 |
| 5 | Data access/validation (revised 2026-12-01) | Native MongoDB driver + `express-validator` | Mongoose + Zod (original, rejected); hand-written guards | Direct driver control and Express-native validation; cost is explicit TypeScript typing + index rules instead of ODM schemas | ADR-005 (revised) |
| 6 | Date representation | `YYYY-MM-DD` calendar date + local wall-clock times with Asia/Dhaka metadata; one date library | Ad-hoc `Date` strings; UTC instants | No date shifting; cost = explicit conversion rules and one dependency | ADR-006 |
| 7 | Booking reference | `RTB-YYYYMMDD-XXXXXX` random suffix + unique index retry | Sequential counter / DB ObjectId only | Human-readable and collision-safe; slight retry complexity | ADR-007 |
| 8 | Scale/integrations | Single process, no cache/queue, no external integrations now | Adapters/queues/microservices upfront | Avoids overengineering; would need work later if scope changes | ADR-008 |
| 9 | Client data fetching | Client-side API modules; no Next.js data proxy | Server Components calling API directly | One contract, simple; cost = client-side loading states | ADR-002 |

---

## 12. Status of open items

Technical blockers UD-01/02/06/08/10/11 are resolved by the accepted ADR-003…ADR-007 (auth, concurrency, libraries, dates, booking reference). UD-07 (exact search/detail fields) remains **open**.

AMB-09 assumptions (A-01/A-02/A-04/A-05/A-08) were confirmed by the owner on 2026-11-30; A-08 establishes the origin-stop departure as the cancellation cutoff. All data-model flags DD-01…DD-14 are resolved in `database-design.md` v1.0. The only open item is UD-07 (extra search/detail fields).

**No implementation, package installation, or framework setup has been performed.**
