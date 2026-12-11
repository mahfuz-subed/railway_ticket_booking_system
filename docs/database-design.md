# MongoDB Data Model — Railway Ticket Booking System

> **Status: FINAL — approved 2026-11-30. Implementation in progress as of 2026-12-05.**
> **Revision 2026-12-01:** ADR-005 revised — native MongoDB driver +
> `express-validator`; Mongoose/Zod and ODM schema validation removed.
> **Revision 2026-12-04:** ADR-009 supersedes ADR-003 — Better Auth owns the
> auth collections and the `user.role` field. The old `tokenVersion` /
> `passwordHash` domain fields are removed from this design.
> Derived from `PRD.md` v1.1, `architecture.md` v1.0 (FINAL) and accepted
> ADR-003/004/005/006/007/008. Collections marked **FUTURE — NOT IN v1** are
> design placeholders only; they require a PRD amendment and a new ADR before
> implementation. MongoDB schema code is intentionally not written here.
> All design flags (DD-01…DD-14) and assumptions A-01/A-02/A-04/A-05/A-08 are
> resolved (§12). The only product-level item still open is UD-07 (extra
> search/detail fields).

**Version:** 1.0 (final) · **Date:** 2026-11-30 · **Source of truth:** `PRD.md` v1.1

---

## 1. Scope of the model

| Collection | Phase | Basis |
| --- | --- | --- |
| `user` | **v1 — Better Auth managed** | FR-01/02/03, ADR-009; default `role: "passenger"` |
| `session`, `account`, `verification` | **v1 — Better Auth managed** | ADR-009; auth sessions and credentials, not domain data |
| `stations` | **v1** | A-05 (seeded stations), FR-04/05/06 |
| `trains` | **v1** | FR-04/05/06, ADR-006 (embedded stops + local times) |
| `seats` | **v1** | FR-07/08, AMB-02 (numbered list) |
| `bookings` | **v1** | FR-08…FR-12, FR-15, ADR-007 |
| `seat_reservations` | **v1** | ADR-004 — DB-level no-double-booking guarantee |
| `routes`, `schedules`, `coaches` | **FUTURE — NOT IN v1** | No admin role (C-01); DD-01/DD-02 confirmed as embedded/absent in v1 |
| `payments` | **FUTURE — NOT IN v1** | BR-11, C-02; Phase 3 only |

Better Auth manages `session`, `account` and `verification`; there is no custom
token-denylist collection and no `tokenVersion` field (ADR-009). Exact collection
names and indexes are owned by the Better Auth adapter and must be verified at
implementation. There is no server-side booking-draft collection: selection
continuity is client-side state (architecture §4).

---

## 2. Design conventions

- **IDs:** MongoDB `ObjectId` for internal identity; human-readable `reference`
  on bookings only (ADR-007). Natural key `code` for stations.
- **Dates:** `journeyDate` and reservation dates are `YYYY-MM-DD` **strings** in
  Asia/Dhaka — never BSON `Date` or UTC instants (ADR-006, BR-16).
- **Schedule times:** `HH:mm` 24-hour strings with train-level
  `timezone: "Asia/Dhaka"`, `utcOffset: "+06:00"` (ADR-006).
- **Audit timestamps:** `createdAt`, `updatedAt` are UTC `Date` values; never
  used to derive journey dates.
- **Money (DD-06 confirmed):** integer `fareBdtMinor` (paisa) to avoid
  floating-point error; displayed as BDT (৳) with two decimals (FR-19/BR-17).
- **Validation layers:** `express-validator` at the HTTP boundary (ADR-005
  revised), explicit TypeScript document types plus MongoDB indexes for
  persistence, and server-side services for cross-field rules (BR-01…BR-20).
  There is no ODM schema layer. The client never supplies fares, status or
  ownership.
- **Read-only inventory:** no API endpoint mutates `stations`, `trains`, `seats`
  (BR-12); only the developer seed script writes them.

---

## 3. Entity–relationship diagram

```mermaid
erDiagram
    USER ||--o{ BOOKINGS : places
    TRAINS ||--o{ BOOKINGS : used_by
    TRAINS ||--o{ SEATS : has
    TRAINS ||--o{ SEAT_RESERVATIONS : reserved_on
    SEATS ||--o{ SEAT_RESERVATIONS : reserved_as
    BOOKINGS ||--o{ SEAT_RESERVATIONS : creates
    STATIONS ||--o{ TRAINS : served_by_embedded_stops
    BOOKINGS ||--o| PAYMENTS_FUTURE : may_be_paid_by

    USER {
        ObjectId _id PK
        string email UK
        string role
        Date createdAt
    }
    STATIONS {
        ObjectId _id PK
        string code UK
        string name
    }
    TRAINS {
        ObjectId _id PK
        string number UK
        string name
        array classes
        array stops
        string timezone
        string utcOffset
    }
    SEATS {
        ObjectId _id PK
        ObjectId trainId FK
        string class
        string number
    }
    BOOKINGS {
        ObjectId _id PK
        string reference UK
        ObjectId ownerId FK
        ObjectId trainId FK
        string journeyDate
        string class
        array seatIds
        int fareBdtMinor
        string status
    }
    SEAT_RESERVATIONS {
        ObjectId _id PK
        ObjectId trainId FK
        string journeyDate
        ObjectId seatId FK
        string class
        ObjectId bookingId FK
    }
    PAYMENTS_FUTURE {
        ObjectId _id PK
        ObjectId bookingId FK
        int amountBdtMinor
        string status
    }
```

**Relationship notes**
- `STATIONS → TRAINS` is a **logical** relationship through embedded
  `trains.stops[].stationCode`, not a foreign key array on stations.
- `BOOKINGS → SEAT_RESERVATIONS` is one-to-many (one reservation per booked
  seat, 1–6 per booking).
- `BOOKINGS → PAYMENTS_FUTURE` is shown for future context only; it does not
  exist in v1.

---

## 4. v1 collections

### 4.1 `user` (Better Auth managed)

Better Auth owns this collection and the `session`, `account` and `verification`
collections. The fields below are the ones our domain relies on; the adapter may
add fields. Exact shape is verified during implementation (Operation 6).

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal only; never serialized in API responses. |
| `email` | string | Yes | Unique, stored lowercase and trimmed; case-insensitive uniqueness confirmed (DD-11). |
| `role` | enum string | Yes | `"passenger"` (default), `"operator"`, `"admin"` (ADR-009). Derived from the server session; never trusted from the client. |
| `createdAt` | Date (UTC) | Yes | Audit only. |
| `updatedAt` | Date (UTC) | Yes | Audit only. |

Credentials and password hashes live in the Better Auth `account` collection,
not on `user`. There is no `passwordHash` or `tokenVersion` field in our domain
model (ADR-009 supersedes ADR-003).

**Relationships:** one user → many bookings via `bookings.ownerId`.
**Indexes:** `{ email: 1 }` **unique** with case-insensitive collation (DD-11 confirmed);
`{ _id: 1 }` implicit. Adapter-owned indexes apply to the auth collections.
**Validation:** email uniqueness at DB level (AC-02); password policy ≥ 8 chars
enforced by Better Auth configuration (BR-06/AC-19).
**Queries:** session/role lookup by the Better Auth session token; bookings are
filtered by owner id from that server session (BR-07).
**Role changes (ADR-010, implemented):** a privileged domain endpoint updates
`role` with a native-driver `$set` after checking the admin session;
`input: false` only blocks client-supplied values on Better Auth routes. The
collection shape and indexes do not change.

---

### 4.2 `stations`

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal. |
| `code` | string | Yes | Unique, uppercase, 3–5 letters (e.g. `DAC`); natural key used in trains and searches. |
| `name` | string | Yes | Trimmed, 1–100 chars. |

**Relationships:** natural key referenced by `trains.stops[].stationCode` (DD-08 confirmed); no write API.
**Indexes:** `{ code: 1 }` **unique**.
**Validation:** seed script validates format and uniqueness; search input must
match a known code or the search returns a helpful empty state (FR-17).
**Queries:** validate origin/destination codes; resolve codes to names in search
results and train detail.

---

### 4.3 `trains`

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal. |
| `number` | string | Yes | Unique train identity (DD-07 confirmed); pattern fixed in `api-contract.md`. |
| `name` | string | No | Optional display label; falls back to `number` (DD-07 confirmed). |
| `timezone` | string | Yes | Constant `"Asia/Dhaka"` (ADR-006). |
| `utcOffset` | string | Yes | Constant `"+06:00"` (ADR-006). |
| `classes` | array of `{ class: enum("AC","NON_AC"), fareBdtMinor: int }` | Yes | At least one; unique class values; `fareBdtMinor >= 0`; two classes confirmed (A-04). |
| `stops` | array of `{ stationCode: string, order: int, arrivalTime?: string, departureTime?: string }` | Yes | ≥ 2 stops; unique `order` and `stationCode` per train; times match `HH:mm`; times are Asia/Dhaka wall-clock. |
| `createdBy` | string | Yes (new trains) | User id from the server session (ADR-013); never client-supplied. Old seeded trains may lack it until backfilled. |
| `createdAt`, `updatedAt` | Date (UTC) | Yes | Audit only. |

**Relationships:** one train → many seats, bookings and reservations; stops
reference `stations.code`.
**Indexes:**
- `{ number: 1 }` **unique** (enforced in code at startup).
- `{ createdBy: 1 }` — supports future "trains created by this operator" queries.
- `{ "stops.stationCode": 1 }` multikey — supports searching trains serving a station.
- `{ "classes.class": 1 }` multikey — optional support for class-filtered queries.

**Validation (DD-14 confirmed):** stop order must be strictly increasing; first
stop's `arrivalTime` and last stop's `departureTime` may be absent; service
checks origin comes before destination for FR-04.
**Queries (DD-14 confirmed):**
- Search: filter trains whose `stops` contain both origin and destination codes,
  then verify `order(origin) < order(destination)` in the **service layer** (not
  an aggregation `$filter`). Journey date does **not** filter the train
  document: all trains run on every journey date (DD-03 confirmed).
- Train detail: fetch by `_id` and return `stops` sorted by `order` (FR-06).
- Fare lookup by `classes.class` for server-derived booking fare (BR-05).

---

### 4.4 `seats`

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal; used by reservations/bookings. |
| `trainId` | ObjectId (ref `trains`) | Yes | Required. |
| `class` | enum("AC","NON_AC") | Yes | Must exist in `trains.classes`. |
| `number` | string | Yes | Numbered list (AMB-02); no coach concept in v1 (DD-01 confirmed). |

**Relationships:** one seat → many `seat_reservations` (across dates); belongs to
one train.
**Indexes:**
- `{ trainId: 1, class: 1, number: 1 }` **unique** — seat identity.
- `{ trainId: 1, class: 1, number: 1 }` also serves sorted availability lists.

**Validation:** seat class must be one of the train's configured classes;
numbers unique within a train+class.
**Queries:** list seats by `trainId` + `class`, sorted by `number`, for the
guest availability view (FR-07). No per-date field — availability is derived
from `seat_reservations` (§6).

---

### 4.5 `bookings`

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal; never exposed as the customer reference. |
| `reference` | string | Yes | Unique; `^RTB-\d{8}-[A-Z2-9]{6}$` (ADR-007). |
| `ownerId` | ObjectId (ref `user`) | Yes | Owner comes from the server session (ADR-009); ownership enforced server-side (BR-07). |
| `trainId` | ObjectId (ref `trains`) | Yes | Server-derived from validated input. |
| `journeyDate` | string | Yes | `YYYY-MM-DD` calendar date in Asia/Dhaka; future at creation (BR-04). |
| `class` | enum("AC","NON_AC") | Yes | Must match all booked seats. |
| `seatIds` | array of ObjectId (ref `seats`) | Yes | Length 1–6 (BR-02), all unique, all same class (server check). |
| `fareBdtMinor` | int32 | Yes | Server-derived snapshot from `trains.classes` (BR-05/BR-17); informational only. |
| `status` | enum("unpaid","paid","cancelled") | Yes | Single status: `unpaid` at creation, `paid` after a validated payment, `cancelled` on cancellation. No separate payment status (amended 2026-12-07, BR-10). |
| `createdAt`, `updatedAt` | Date (UTC) | Yes | Audit. |
| `cancelledAt` | Date (UTC) | No | Set when cancellation succeeds (BR-08). |

**Relationships:** owner → `user`; train → `trains`; seats → `seats`;
one booking → many `seat_reservations`; future → payments.
**Indexes:**
- `{ reference: 1 }` **unique** (ADR-007). Booking lookup by reference remains passenger-only (BR-13, DD-12 confirmed).
- `{ ownerId: 1, createdAt: -1 }` — "my bookings" list (FR-10).
- `{ trainId: 1, journeyDate: 1, status: 1 }` — operational/consistency lookups.
- `{ ownerId: 1, status: 1 }` — optional, if filtering active bookings.

**Validation:** `express-validator` validates shape at the boundary; services
enforce seat count, class consistency, future departure, ownership, and
repeat-cancellation rules (BR-19). No client-supplied fare, status or owner is
ever trusted.
**Queries:** list own bookings sorted by `createdAt`; detail by `reference` +
`ownerId`; cancel by `reference`/`_id` + `ownerId` with status pre-check.

---

### 4.6 `seat_reservations`

This is the concurrency-critical collection (ADR-004).

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal. |
| `trainId` | ObjectId (ref `trains`) | Yes | Part of uniqueness key. |
| `journeyDate` | string | Yes | `YYYY-MM-DD` Asia/Dhaka calendar date; part of uniqueness key. |
| `seatId` | ObjectId (ref `seats`) | Yes | Part of uniqueness key. |
| `class` | enum("AC","NON_AC") | Yes | Denormalized from `seats` for availability queries. |
| `bookingId` | ObjectId (ref `bookings`) | Yes | In v1 every reservation belongs to a confirmed booking. |
| `createdAt` | Date (UTC) | Yes | Audit. |

**Relationships:** each document links a seat to the booking that holds it on a
specific train/date.
**Indexes:**
- `{ trainId: 1, journeyDate: 1, seatId: 1 }` **unique** — the database-level
  guarantee that a seat cannot be reserved twice for the same train/date (BR-01,
  NFR-01, AC-08).
- `{ bookingId: 1 }` — delete all reservations on cancellation.
- `{ trainId: 1, journeyDate: 1, class: 1 }` — availability lookup.

**Validation:** one document per reserved seat; no `status` field in v1 (no
holds — ADR-004); reservations are created and deleted only inside transactions.
**Queries:**
- Availability for `(trainId, journeyDate, class)`: read `seats` for that
  train/class and mark a seat `booked` when a matching reservation exists.
- Conflict detection: insert fails with duplicate-key → transaction aborts →
  mapped to structured `409` (BR-09).
- Cancellation: `deleteMany({ bookingId })` in the same transaction that sets
  booking status to `cancelled` (AC-11).

---

### 4.7 `chats` (owner-added 2026-12-10)

This collection is outside the original v1 scope; it was added by owner request
to support the passenger chat page (`chat-api.md`). It stores completed
exchanges only — no streaming state and no conversation threads yet.

| Field | Type | Required | Validation / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal; never serialized. |
| `ownerId` | string | Yes | Better Auth user id from the session, never from the request body. |
| `text` | string | Yes | Trimmed user message, 1–2000 characters. |
| `reply` | string | Yes | `output_text` returned by Gemini. |
| `model` | string | Yes | Model name used for this exchange, from env config. |
| `createdAt` | Date (UTC) | Yes | Audit timestamp. |

**Indexes:** none yet. No history endpoint exists, so there is no query pattern
to optimise; add `{ ownerId: 1, createdAt: -1 }` when history is implemented.
**Validation:** the service validates text and config before calling Gemini;
a failed AI call writes no document. Only the reply is returned to the client.

---

## 5. FUTURE — NOT IN v1 (design placeholders only)

### 5.1 `payments` — Phase 3, unapproved
| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Internal. |
| `bookingId` | ObjectId (ref `bookings`) | Yes | One payment per booking? DD-05. |
| `provider` | string | Yes | Provider identifier — undecided. |
| `providerReference` | string | Yes | Idempotency + reconciliation key — undecided. |
| `amountBdtMinor` | int32 | Yes | Must equal the booking's fare snapshot. |
| `currency` | string | Yes | Constant `BDT`. |
| `status` | enum | Yes | Proposed: `pending`/`succeeded`/`failed`/`refunded` — undecided. |
| `failureCode` | string | No | Provider error, never exposed verbatim to users. |
| `createdAt`, `updatedAt` | Date (UTC) | Yes | Audit. |

**Indexes (proposed):** `{ bookingId: 1 }` unique if one-to-one; `{ providerReference: 1 }` unique; `{ status: 1 }`.
**Consistency questions (DD-05):** single source of truth for payment state
(a future payment doc vs the existing `bookings.status = "paid"`); status values
beyond BR-10; idempotency on charge/retry; what happens to reservations when a
payment fails; refunds on cancellation. **No `payments` document or v1 payment
endpoint is implemented.**

### 5.2 `routes`, `schedules`, `coaches` — Phase 4, unapproved
Confirmed (DD-01/DD-02): these remain **embedded or absent in v1**.
- **Routes:** stops stay embedded in `trains.stops` (FR-06, BR-12). No separate
  collection; extracting one would change the search query and require an ADR.
- **Schedules:** times stay embedded in `trains.stops` and apply to every
  journey date (DD-03 confirmed).
- **Coaches:** no coach collection; seat identity is `(trainId, class, number)`
  (DD-01 confirmed). Adding coaches would change the seat/reservation indexes.

These collections are **not created**; they are listed so dependencies are visible.

---

## 6. Journey-specific seat availability

Availability is **derived state**, not stored. For a requested
`(trainId, journeyDate, class)`:

1. Read `seats` where `trainId` and `class` match, sorted by `number` (FR-07).
2. Read `seat_reservations` where `trainId`, `journeyDate`, `class` match.
3. Mark a seat `booked` if its `seatId` appears in that reservation set; otherwise `free`.
4. Return the numbered list with a per-seat status — never a cached free count.

**Why this is safe:** BR-01 locks a seat for the entire train/date (no
origin/destination segment logic), so the reservation key needs only
`(trainId, journeyDate, seatId)`. Immediate consistency is enough for a local
demo; no read model, cache, or queue is introduced (ADR-008).

**Consequence:** availability can be stale by the time a user submits a booking;
that is expected and handled by the `409` conflict path (BR-09, ALT-07).

---

## 7. Temporary reservations — resolved

**Decision (confirmed 2026-11-30): no holds.** Keep the accepted ADR-004
behaviour: a competing booking receives `409` and refreshes availability.
`seat_reservations` therefore has no `status`, `expiresAt` or hold lifecycle in
v1, and `bookingId` is always required.

A hold design (`held`/`confirmed` status, nullable `bookingId`, TTL expiry) was
considered and **rejected** because it reverses an accepted decision and adds
timers and lifecycle state (DD-04). Do not reintroduce it without a new ADR and
explicit owner approval.

---

## 8. Concurrent bookings and consistency

### 8.1 Create booking (accepted design)
1. Validate request at the boundary (`express-validator`) and check authentication/ownership.
2. Resolve train, class, seats and server-side fare; verify BR-02/03/04.
3. Inside **one MongoDB transaction** (ADR-004):
   - insert the `bookings` document with generated `reference` (ADR-007);
   - insert one `seat_reservations` document per selected seat.
4. On duplicate-key from the unique reservation index: abort, return `409`
   with a structured error, create nothing (AC-08).
5. On reference collision: retry reference generation a bounded number of times
   inside the same transaction; on exhaustion, return generic `500` and log.
6. Commit → return `201` with the booking reference.

### 8.2 Cancel booking
1. Find booking by reference/id **and** `ownerId`.
2. If `status = "cancelled"`, reject gracefully without changing state (BR-19, AC-22).
3. If departure has passed (Asia/Dhaka **origin-stop** departure — A-08 confirmed), reject (BR-08/AC-12).
4. In one transaction: set `status = "cancelled"`, set `cancelledAt`, and
   `deleteMany` reservations by `bookingId` — seats become available again (AC-11).

### 8.3 Invariants the database must enforce
- No two reservations for the same `(trainId, journeyDate, seatId)`.
- Unique email and unique booking reference.
- Seat identity unique per `(trainId, class, number)`.
- All multi-document booking/cancellation changes occur in a transaction.
- Audit timestamps are UTC; journey dates are Asia/Dhaka calendar strings.

---

## 9. Payment status consistency (future only)

Out of v1 (BR-11/C-02). Confirmed 2026-11-30 (DD-05): **no payment fields, status values or endpoints in v1**; the collection sketch below remains an unapproved Phase 3 placeholder. Amended 2026-12-06: the booking-side status `unpaid` is now allowed at creation so a booking can be saved before payment exists (`booking-unpaid-api.md`). This adds no payment field or endpoint and leaves the questions below open. If Phase 3 is later approved, the model must answer:
- Is `payments.status` authoritative, or is payment state denormalized onto
  `bookings`? Two sources of truth would drift.
- Does `bookings.status` gain values such as `awaiting_payment`? BR-10 now
  uses the single `status` field (`unpaid`/`paid`/`cancelled`);
  payment-specific statuses remain undecided.
- How is a charge made idempotent (provider reference + idempotency key)?
- On cancellation, is a refund requested before or after releasing seats?
- Does a failed payment release or hold reservations?

Amended 2026-12-07: a validated payment sets `bookings.status = "paid"`. There
is no `paymentStatus` field and no `payments` collection document; the
questions above remain open.

---

## 10. Embedding vs referencing decisions

| Data | Decision | Why |
| --- | --- | --- |
| Train stops + local schedule times | **Embed** in `trains.stops` | Small, bounded, always read with the train, never user-modified (BR-12). |
| Class fares | **Embed** in `trains.classes` | 2 classes (A-04); always needed with search/booking; no independent updates. |
| Stations | **Reference by `code`** from embedded stops | Shared across trains; looked up independently; seed-managed. |
| Seats | **Separate collection** referencing `trains` | Large, queried per class, referenced by reservations; embedding would duplicate availability state. |
| Journey availability | **Derived** from `seat_reservations` | Never stored; avoids stale free counters and update anomalies. |
| Reservations | **Separate collection** with unique key | High growth, date-specific, concurrency-critical, deleted on cancellation. |
| Bookings | **Separate collection** referencing user/train/seat IDs | Independent lifecycle, ownership rules, status transitions; fare snapshot stored because seeded fares could change in future. |
| Seat IDs on a booking | **Referenced array** (not embedded seat documents) | Seat inventory is shared and immutable in v1; avoid duplicating seat data. |
| Payments (future) | **Separate collection** | Different lifecycle and provider data; not part of v1. |
| Routes/schedules/coaches (future) | **Deferred** | Would only be justified by Phase 4 management requirements. |

---

## 11. Important query patterns and index support

| Pattern | Collection / index | Notes |
| --- | --- | --- |
| Login / auth | Better Auth `user.unique.email`, `session`, `account` | Role and owner id come from the server session; no `tokenVersion` comparison. |
| Search trains by origin/destination/date | `trains` multikey `stops.stationCode` | Date does not constrain the train in v1 (DD-03); order check in service/aggregation. |
| Train detail with schedule | `trains` by `_id` | Return `stops` sorted by `order`. |
| Availability for train/date/class | `seats` by `(trainId, class)` + `seat_reservations` by `(trainId, journeyDate, class)` | Derived, not cached. |
| Create booking atomically | `bookings` + `seat_reservations` in transaction | Unique reservation index → `409` on conflict. |
| List my bookings | `bookings` `(ownerId, createdAt:-1)` | Projection excludes internal fields. |
| Booking detail / cancel | `bookings` `reference` unique + `ownerId` filter | Ownership enforced server-side. |
| Release seats on cancel | `seat_reservations` by `bookingId`, then delete | Same transaction as status update. |
| Future payment lookup | `payments` by `bookingId` / `providerReference` | Not in v1. |

---

## 12. Design decision status

### Resolved (owner, 2026-11-30)

| ID | Decision |
| --- | --- |
| DD-01 | **No coaches in v1.** Seat identity stays `(trainId, class, number)`. |
| DD-03 | **All trains run on every journey date.** No operating-days model in v1. |
| DD-04 | **No temporary holds.** Keep `409` + refresh; ADR-004 unchanged. |
| DD-05 | **No v1 payment fields.** `payments` stays an unapproved Phase 3 placeholder. |
| DD-10 / A-08 | **Cancellation cutoff is the passenger's origin-stop departure.** |
| AMB-09 | A-01 (one-way), A-02 (self-only), A-04 (two classes), A-05 (seeded stations) **confirmed**. |
| DD-02 | **Stops/schedules stay embedded in `trains`**; no separate collections in v1. |
| DD-06 | **Integer paisa** storage; display as BDT with two decimals. |
| DD-07 | **Unique `number` + optional `name`** for train identity. |
| DD-08 | **Station `code` is the natural key** referenced by stops. |
| DD-09 | **Delete reservations** on cancellation (ADR-004 unchanged). |
| DD-11 | **Lowercase + case-insensitive collation** for email uniqueness. |
| DD-12 | **Passenger-only** booking lookup by reference (BR-13 unchanged). |
| DD-13 | **Passed-departure bookings keep status `confirmed`**; no expiry status or cleanup job in v1 (BR-10 unchanged). |
| DD-14 | **Service-side order check** for search; first departure / last arrival times optional. |

### Remaining open item

Only **UD-07** (exact search/detail fields beyond the FR-05/FR-06 minimum) is
still open at product level. It does not block the six v1 collections: keep the
documented minimum fields until the owner confirms additions.

---

## 13. Next documentation step

`docs/data-model.md` should be the short implementation-facing companion: the
final native-driver collection/index definitions, TypeScript document types and
`express-validator` chains, written **before** any code. All data-model
decisions are now resolved (§12); only UD-07 affects field selection and can be
handled by keeping the documented FR-05/FR-06 minimum.
This document remains the design rationale; no code or package installation has
been performed.
