# REST API Specification — Railway Ticket Booking System

> **Status: FINAL — approved 2026-12-01. Auth section revised 2026-12-04; admin role endpoint added 2026-12-04 (ADR-010 accepted); train creation endpoint added 2026-12-05 (ADR-013); booking save-only slice added 2026-12-06 (`booking-unpaid-api.md`).**
> Derived from `PRD.md` v1.1 (FINAL), `architecture.md` v1.0 (FINAL),
> `database-design.md` v1.0 (FINAL), ADR-009 and accepted
> ADR-004/005/006/007/008. ADR-003 is superseded by ADR-009.
> The machine-readable v1 contract is `openapi.yaml` in this directory; both
> documents were cross-checked endpoint-by-endpoint on 2026-12-01 and agree.
> Payment verification is documented only as a **FUTURE — NOT IN v1**
> placeholder (§9); no payment path exists in `openapi.yaml`.

**Version:** 1.1 (final) · **Date:** 2026-12-01 · **Amended:** 2026-12-01
(security review: Origin required on state-changing requests, 16 KB body limit,
rate-limit values, and `429 RATE_LIMITED`; ADR-005 revision: `express-validator`
replaces Zod)

---

## 1. Scope and endpoint inventory

| Module | ID | Method + URL | Auth | Requirement |
| --- | --- | --- | --- | --- |
| Auth | API-A01 | `POST /api/auth/sign-up/email` | Public | FR-01 |
| Auth | API-A02 | `POST /api/auth/sign-in/email` | Public | FR-02 |
| Auth | API-A03 | `POST /api/auth/sign-out` | Authenticated | FR-03 |
| Auth | API-A04 | `GET /api/auth/get-session` | Session lookup | FR-02, FR-20 |
| Admin | API-ADM01 | `PATCH /api/v1/admin/users/role` | Admin (session) | ADR-009, ADR-010 |
| Admin | API-ADM02 | `GET /api/v1/admin/users` | Admin (session) | ADR-011 |
| Admin | API-ADM03 | `GET /api/v1/admin/users/summary` | Admin (session) | Owner request 2026-12-10 |
| Chat | API-C01 | `POST /api/v1/chats` | Passenger (session) | Owner request 2026-12-10 |
| Train | API-T01 | `GET /api/trains?origin=&destination=&date=` | Public (Guest) | FR-04, FR-05, FR-17 |
| Train | API-T02 | `GET /api/trains/{trainNumber}` | Public (Guest) | FR-06 |
| Train | API-T03 | `POST /api/v1/trains` | Operator / Admin (session) | ADR-013 |
| Seat | API-S01 | `GET /api/trains/{trainNumber}/availability?date=&class=` | Public (Guest) | FR-07 |
| Booking | API-B01 | `POST /api/bookings` | Passenger | FR-08, FR-09, FR-15 |
| Booking | API-B02 | `GET /api/bookings` | Passenger | FR-10 |
| Booking | API-B03 | `GET /api/bookings/{reference}` | Passenger (owner) | FR-11 |
| Booking | API-B04 | `PATCH /api/bookings/{reference}/cancel` | Passenger (owner) | FR-12, FR-18 |
| Booking | API-B05 | `GET /api/bookings/train/{trainNumber}` | Operator / Admin | Owner request 2026-12-09 |
| Booking | API-B06 | `GET /api/bookings/all` | Operator / Admin | Owner request 2026-12-12 |

**Explicitly absent in v1:** payment endpoints, train edit/delete/private-list
endpoints, station/seat inventory-mutation endpoints,
seat-hold/reservation-management endpoints, guest booking lookup, password
reset, and email verification. The privileged/operator surfaces are
role-assignment API-ADM01 (ADR-010, implemented), admin user list API-ADM02
(ADR-011, implemented), and train creation API-T03 (ADR-013).

---

## 2. Global conventions

### 2.1 Transport
- Base URL: relative `/api` (host is environment-specific; no port committed).
- `Content-Type: application/json` on requests and responses.
- All protected requests send the session cookie with `credentials: 'include'`.
  There is **no** Bearer-token alternative.
- Origin/Referer check on every state-changing request (`POST`, `PATCH`); a
  mismatch **or a missing Origin header** is rejected before business logic
  with `403 CSRF_REJECTED` (ADR-003, SEC-03).
- JSON request bodies are limited to 16 KB (SEC-05).
- Rate limits use the already-approved in-memory `express-rate-limit`: 5
  attempts/15 min/IP on sign-up and sign-in; 10 requests/hour/user+IP on booking
  creation; 100 requests/15 min/IP globally. Exceeded limits return
  `429 RATE_LIMITED` (SEC-05/07). These are local-demo values, not SLAs.

### 2.2 Success format
Every successful response uses:

```json
{
  "data": { "...": "..." },
  "meta": {
    "requestId": "01J...",
    "timezone": "Asia/Dhaka"
  }
}
```

- `data` is an object or an array — never a bare scalar.
- `meta.requestId` is server-generated for correlation; `meta.timezone` is
  always `"Asia/Dhaka"` for endpoints returning schedule/date data.
- List endpoints include `meta.count`. There is no pagination in v1.
- **Exception:** endpoints under `/api/auth/*` are owned by Better Auth and
  return the library's own payloads. The client uses the Better Auth client
  helper; it must not hand-parse or trust undocumented fields. Domain endpoints
  keep the envelope above (ADR-009).

### 2.3 Error format
Every error response uses:

```json
{
  "error": {
    "code": "SEAT_CONFLICT",
    "message": "One or more selected seats were just booked. Please refresh availability.",
    "details": [
      { "field": "seatNumbers", "message": "Seat 12 is no longer available." }
    ],
    "requestId": "01J..."
  }
}
```

- `code` and `message` are required; `details` and `requestId` are optional.
- `details[].field` uses the request field path (e.g. `date`, `seatNumbers[1]`).
- Approved 2026-12-02: `express-validator` failures are normalized into this
  envelope by a shared middleware; raw validator errors are never returned
  (ADR-005 revised).
- Auth errors from Better Auth are mapped to user-facing messages by the client
  auth adapter; this envelope applies to our domain endpoints (ADR-009).
- **Never** return stack traces, MongoDB errors, provider errors or user data
  in `message` (NFR-09, AC-13).

### 2.4 Standard codes

| HTTP | `error.code` | When |
| --- | --- | --- |
| 400 | `MALFORMED_JSON` | Body is not valid JSON. |
| 401 | `AUTH_REQUIRED` | No valid Better Auth session on a protected endpoint; covers missing, invalid and expired sessions. The client redirects to login with the draft preserved (FR-20/AC-24). |
| 403 | `CSRF_REJECTED` | Origin/Referer check failed. |
| 404 | `NOT_FOUND` | Unknown resource **or** a booking owned by someone else. |
| 409 | `EMAIL_TAKEN` | Registration email already exists. |
| 409 | `SEAT_CONFLICT` | Duplicate reservation key; booking aborted (AC-08). |
| 409 | `BOOKING_ALREADY_CANCELLED` | Repeated cancellation (AC-22). |
| 409 | `DEPARTURE_PASSED` | Cancellation after origin-stop departure (AC-12). |
| 422 | `VALIDATION_FAILED` | `express-validator` request validation failed; see `details`. |
| 429 | `RATE_LIMITED` | Rate limit exceeded; optional `Retry-After` header. |
| 500 | `INTERNAL_ERROR` | Unexpected fault; details logged server-side only. |

### 2.5 Date, time and money
- `journeyDate`: `YYYY-MM-DD` calendar date in Asia/Dhaka; never a UTC instant
  (ADR-006). `date` query parameters use the same format.
- Schedule times: `HH:mm` wall-clock strings with `timezone: "Asia/Dhaka"` and
  `utcOffset: "+06:00"` on train resources.
- `createdAt`, `updatedAt`, `cancelledAt`: UTC ISO-8601 strings; audit only.
- Money object used everywhere a fare appears:

```json
{ "amountMinor": 125000, "currency": "BDT", "display": "৳1250.00" }
```

`amountMinor` is integer paisa (DD-06); `display` is BDT with two decimals
(BR-17/FR-19). The server derives all fares from seeded train data (BR-05).

### 2.6 Identifiers
- Public identity: `trainNumber` for trains, `reference` for bookings, station
  `code` for stations. Internal MongoDB ObjectIds are **never** serialized.
- Booking URLs use the human-readable reference, e.g.
  `/api/bookings/RTB-20261210-ABC123` (ADR-007, DD-12).
- Seat numbers (not seat ObjectIds) are sent by the client; the server resolves
  them internally (AS-01).

### 2.7 Cookie
`Set-Cookie` on successful Better Auth sign-up/sign-in is owned by Better Auth.
The cookie is httpOnly; the exact name, flags and lifetime are
configuration-owned and recorded during implementation (ADR-009). No Bearer
token is accepted.

Sign-out invalidates the Better Auth session server-side; no `tokenVersion`
field is used (ADR-009).

---

## 3. Auth module (Better Auth)

Better Auth owns the entire `/api/auth/*` surface. These routes are provided by
the library handler; we do not re-implement registration, login, logout or
session storage ourselves. Exact request and response payloads are defined by
Better Auth and must be verified at implementation; only the guarantees below
are part of this contract.

| ID | Method / URL | Purpose | Auth |
| --- | --- | --- | --- |
| API-A01 | `POST /api/auth/sign-up/email` | Create an account with email + password. New accounts always have `role: "passenger"`. | Public |
| API-A02 | `POST /api/auth/sign-in/email` | Authenticate and establish the session cookie. | Public |
| API-A03 | `POST /api/auth/sign-out` | End the session server-side and clear the cookie. | Authenticated |
| API-A04 | `GET /api/auth/get-session` | Read the current session (used for auth state and role). | Session lookup |

Contract rules:

- Email is unique with case-insensitive collation (DD-11); password policy ≥ 8
  characters is enforced in Better Auth configuration (BR-06, AC-19).
- Login failures use one generic message; the API does not reveal whether an
  email is registered (accepted risk SEC-01).
- `role` is stored on the user record, derived from the server session, and
  never accepted from the client (ADR-009). New accounts are passengers;
  operator/admin assignments are a future admin operation.
- Session cookies are httpOnly; no Bearer token is accepted. Exact cookie name,
  flags and lifetime are set by Better Auth configuration and recorded during
  implementation.
- Origin checks, the 16 KB body limit and the rate limits from §2 still apply.
- Errors for these routes come from Better Auth; the client maps them into the
  user-facing messages in `docs/ui-ux-plan.md`. The `{ error }` envelope in §2.3
  applies to our domain endpoints, not to library-owned auth routes.
- **Trace:** FR-01/02/03/20, BR-06/13, AC-01/02/03/19/24, ADR-009.

### API-ADM01 — Change a user's role (ADR-010, implemented)

> Implemented 2026-12-04 (ADR-010 accepted) and wired to the client table.

- **Method / URL:** `PATCH /api/v1/admin/users/role`. (`openapi.yaml` uses
  `/v1/admin/users/role` because its `servers.url` is `/api`. This follows the
  implemented `/api/v1` mount; see the stale-URL note in ADR-010.)
- **Purpose:** let an admin set one account to `passenger`, `operator` or
  `admin` (ADR-009, `admin-dashboard.md`).
- **Auth:** session required; the actor's **session-derived** `role` must be
  `admin`. The client never supplies the actor's role or identity. Origin check
  applies; 10 requests/hour/IP.
- **Request body:** `{ "email": "passenger@example.com", "role": "operator" }`.
  `email` must be a valid email; `role` must be one of the three ADR-009 values.
  Unknown fields are ignored. Internal ObjectIds are never sent or returned.
- **Behaviour:** unknown email → `404 NOT_FOUND`; changing one's own role →
  `409 SELF_ROLE_CHANGE_FORBIDDEN`; repeating the current role is idempotent →
  `200`. Only `user.role` is updated, via the model's native-driver collection.
- **Response `200`:**

```json
{
  "data": { "email": "passenger@example.com", "role": "operator" },
  "meta": { "requestId": "01J..." }
}
```

- **Errors:** `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `403 CSRF_REJECTED`,
  `404 NOT_FOUND`, `409 SELF_ROLE_CHANGE_FORBIDDEN`, `422 VALIDATION_FAILED`,
  `429 RATE_LIMITED`, `500`.
- **Trace:** ADR-009, ADR-010, `admin-dashboard.md`.

### API-ADM02 — List users (ADR-011, implemented)

> Implemented 2026-12-05 (ADR-011 accepted) and wired to the client table.

- **Method / URL:** `GET /api/v1/admin/users`. (`openapi.yaml` uses
  `/v1/admin/users` because its `servers.url` is `/api`.)
- **Purpose:** supply the admin user table and its role counts
  (`admin-users-table.md`).
- **Auth:** session required; the actor's **session-derived** role must be
  `admin`. `GET` needs no Origin check; the global rate limit applies.
- **Response `200`:**

```json
{
  "data": [
    {
      "email": "rahim@example.com",
      "name": "Rahim Ahmed",
      "role": "passenger",
      "createdAt": "2026-12-01T06:00:00.000Z"
    }
  ],
  "meta": { "count": 1, "requestId": "01J..." }
}
```

- **Rules:** fields are explicitly allow-listed (`email`, `name`, `role`,
  `createdAt`); internal ObjectIds are never serialized. Sorted by `createdAt`
  descending. Unknown stored roles display as `passenger`. No pagination in v1.
- **Errors:** `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `429 RATE_LIMITED`,
  `500`.
- **Trace:** ADR-009, ADR-011, `admin-users-table.md`.

### API-ADM03 — Booking status summary

> **Implemented 2026-12-10:** `GET /api/v1/admin/users/summary` returns booking
> counts by status from a two-stage aggregation over `bookings`. Server-only;
> the admin overview is not wired yet. See `admin-dashboard-summary.md`.

- **Method / URL:** `GET /api/v1/admin/users/summary` (`openapi.yaml` uses
  `/v1/admin/users/summary` because its `servers.url` is `/api`).
- **Auth:** session required; session-derived role must be `admin`.
- **Response `200`:** `{ "data": { "totalBookings": 6, "unpaid": 3, "paid": 2,
  "cancelled": 1 }, "meta": { "requestId": "01J..." } }`. Empty collection →
  all zeros.
- **Errors:** `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `500`.
- **Trace:** owner request 2026-12-10, `admin-dashboard-summary.md`.

---

## 4. Train module

### API-T01 — Search trains
- **Method / URL:** `GET /api/trains?origin=DAC&destination=CHT&date=2026-12-10`
- **Purpose:** find trains serving origin before destination (FR-04/FR-05).
- **Auth:** public Guest access (BR-13). No cookie needed.
- **Query parameters:** `origin` (station code), `destination` (station code),
  `date` (`YYYY-MM-DD`, Asia/Dhaka).
- **Validation:** all three required; `origin !== destination`; `date` must be a
  real calendar date; past date → `422 VALIDATION_FAILED` with helpful message
  (FR-17, AC-21). Unknown query keys ignored. Service verifies stop order
  (DD-14); all trains run on every date (DD-03).
- **Response `200`:**

```json
{
  "data": [
    {
      "trainNumber": "T101",
      "name": "Intercity 101",
      "origin": { "code": "DAC", "name": "Dhaka", "departureTime": "08:00" },
      "destination": { "code": "CHT", "name": "Chittagong", "arrivalTime": "16:30" },
      "durationMinutes": 510,
      "faresByClass": [
        { "class": "AC", "fare": { "amountMinor": 125000, "currency": "BDT", "display": "৳1250.00" } }
      ]
    }
  ],
  "meta": { "count": 1, "requestId": "01J...", "timezone": "Asia/Dhaka", "journeyDate": "2026-12-10" }
}
```

- **Empty result:** `200` with `data: []` and `meta.count: 0` — **not** an
  error; the client shows the helpful empty state (FR-17).
- **Errors:** `422 VALIDATION_FAILED`, `500`. (No `403` — CSRF checks apply
  only to state-changing requests.)
- **Trace:** AC-04, AC-21, AC-23. Fields are the FR-05 minimum; UD-07 additions
  are not included.

### API-T02 — Train detail and schedule
- **Method / URL:** `GET /api/trains/{trainNumber}`
- **Purpose:** ordered stops and local schedule times (FR-06).
- **Auth:** public Guest access.
- **Path parameter:** `trainNumber` (existing unique train number, DD-07).
- **Response `200`:**

```json
{
  "data": {
    "trainNumber": "T101",
    "name": "Intercity 101",
    "timezone": "Asia/Dhaka",
    "utcOffset": "+06:00",
    "stops": [
      { "stationCode": "DAC", "stationName": "Dhaka", "order": 0, "departureTime": "08:00" },
      { "stationCode": "CHT", "stationName": "Chittagong", "order": 3, "arrivalTime": "16:30" }
    ],
    "faresByClass": [ { "class": "AC", "fare": { "...": "..." } } ]
  },
  "meta": { "requestId": "01J...", "timezone": "Asia/Dhaka" }
}
```

`arrivalTime` may be absent at the first stop and `departureTime` at the last
(DD-14). Stops are sorted by `order`.
- **Errors:** `404 NOT_FOUND`, `422 VALIDATION_FAILED` (malformed number), `500`.
- **Trace:** AC-05.

### API-T03 — Create a train (ADR-013)
- **Method / URL:** `POST /api/v1/trains` (`openapi.yaml` uses `/v1/trains`
  because its `servers.url` is `/api`).
- **Purpose:** allow an operator or admin to create a new train and record
  its creator (`createdBy`) for future ownership enforcement
  (`train-creation-api.md`, ADR-013).
- **Auth:** session required; the actor's **session-derived** `role` must be
  `operator` or `admin`. The actor's `id` (`createdBy`) and `role` come from
  the server session and are never accepted from the client. Origin check and
  rate limiting apply.
- **Request body:**

```json
{
  "number": "T101",
  "name": "Intercity 101",
  "acFareBdt": "325.00",
  "nonAcFareBdt": "250.00",
  "stops": [
    { "stationCode": "DAC", "departureTime": "08:00" },
    { "stationCode": "CHT", "arrivalTime": "11:40", "departureTime": "12:05" }
  ]
}
```

  `number` matches `^[A-Z][0-9]{2,5}$`; `name` is optional and trimmed;
  `acFareBdt` and `nonAcFareBdt` are non-negative BDT taka amounts converted to
  integer paisa (`fareBdtMinor`) on the server; `stops` has at least 2 stops
  with unique `stationCode` values (`^[A-Z]{3,5}$`) and `HH:mm` Asia/Dhaka
  times. Unknown request fields are ignored.
- **Server-derived fields:** `classes[].class`, `classes[].fareBdtMinor`,
  `stops[].order` (1-based), `timezone` (`"Asia/Dhaka"`), `utcOffset`
  (`"+06:00"`), `createdBy`, `createdAt`, `updatedAt`.
- **Response `201`:** `Location: /api/v1/trains/T101` header and:

```json
{
  "data": {
    "number": "T101",
    "name": "Intercity 101",
    "timezone": "Asia/Dhaka",
    "utcOffset": "+06:00",
    "classes": [
      { "class": "AC", "fareBdtMinor": 32500 },
      { "class": "NON_AC", "fareBdtMinor": 25000 }
    ],
    "stops": [
      { "stationCode": "DAC", "order": 1, "departureTime": "08:00" },
      { "stationCode": "CHT", "order": 2, "arrivalTime": "11:40", "departureTime": "12:05" }
    ],
    "createdBy": "user_01J...",
    "createdAt": "2026-12-05T11:30:00.000Z",
    "updatedAt": "2026-12-05T11:30:00.000Z"
  },
  "meta": { "requestId": "01J..." }
}
```

  No MongoDB ObjectId is serialized.
- **Errors:** `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `403 CSRF_REJECTED`,
  `409 TRAIN_NUMBER_TAKEN`, `422 VALIDATION_FAILED`, `429 RATE_LIMITED`, `500`.
- **Trace:** ADR-013, `train-creation-api.md`, `database-design.md` §4.3.

---

## 5. Seat module

### API-S01 — Seat availability
- **Method / URL:** `GET /api/trains/{trainNumber}/availability?date=2026-12-10&class=AC`
- **Purpose:** numbered seat list with derived per-seat status (FR-07).
- **Auth:** public Guest access (BR-13).
- **Parameters:** `trainNumber` path; `date` (`YYYY-MM-DD`); `class`
  (`AC` | `NON_AC`). Both query parameters required.
- **Validation:** class must be configured for the train (A-04 two classes);
  date validated as in API-T01; unknown keys ignored.
- **Behaviour:** availability is derived from `seats` minus
  `seat_reservations` for `(trainNumber, date, class)`; never cached
  (`database-design.md` §6). No hold/lock is created by reading (DD-04).
- **Response `200`:**

```json
{
  "data": {
    "trainNumber": "T101",
    "journeyDate": "2026-12-10",
    "class": "AC",
    "seats": [
      { "number": "11", "status": "free" },
      { "number": "12", "status": "booked" }
    ]
  },
  "meta": { "freeCount": 1, "bookedCount": 1, "requestId": "01J...", "timezone": "Asia/Dhaka" }
}
```

- **Errors:** `404 NOT_FOUND` (unknown train/class), `422 VALIDATION_FAILED`, `500`.
- **Trace:** AC-06. **No `POST`/`DELETE` reservation endpoint exists** —
  reservations are created only by API-B01 (AS-02).

---

## 6. Booking module

### API-B01 — Create booking

> **Current implementation (2026-12-06):** only the save-only slice is live, at
> `POST /api/v1/bookings`. It stores one booking document with `status:
> "unpaid"`; no seat reservations, fare derivation, future-departure check or
> MongoDB transaction are performed yet. Its response data is
> `{ reference, status, trainNumber, journeyDate, class, seatNumbers, createdAt,
> updatedAt }` inside `{ data, meta: { requestId } }`, with a `Location` header.
> See `booking-unpaid-api.md`. The full contract below is the target design and
> is not yet implemented.

- **Method / URL:** `POST /api/bookings` (target); `POST /api/v1/bookings` (current)
- **Purpose:** reserve 1–6 seats atomically and return a reference
  (FR-08/09/15).
- **Auth:** Passenger (cookie required). Origin check applies.
- **Request body:**

```json
{
  "trainNumber": "T101",
  "journeyDate": "2026-12-10",
  "class": "AC",
  "seatNumbers": ["11", "13"]
}
```

- **Validation:**
  - `trainNumber` exists; `journeyDate` is a future Asia/Dhaka calendar date
    (BR-04); `class` is valid and configured for the train.
  - `seatNumbers` length 1–6 (BR-02), unique, each matching a real seat of that
    train/class (BR-03); each currently free.
  - Client cannot send fare, status, owner, reference or reservation data —
    unknown fields are ignored, not trusted.
- **Concurrency behaviour (ADR-004):**
  1. Server resolves seat numbers to internal IDs and derives the fare.
  2. In **one MongoDB transaction**, insert the booking (with a generated
     reference) and one reservation per seat.
  3. Unique index `(trainId, journeyDate, seatId)` rejects a double-booking;
     the transaction aborts and returns `409 SEAT_CONFLICT` — **nothing is
     created** (AC-08).
  4. Reference collision is retried a bounded number of times inside the
     transaction; exhaustion → `500` with a generic message.
  5. No seat hold is created; a losing client refreshes availability (DD-04).
- **Response `201`:**

```json
{
  "data": {
    "reference": "RTB-20261210-ABC123",
    "status": "paid",
    "trainNumber": "T101",
    "journeyDate": "2026-12-10",
    "class": "AC",
    "seats": [ { "number": "11" }, { "number": "13" } ],
    "fare": { "amountMinor": 250000, "currency": "BDT", "display": "৳2500.00" },
    "createdAt": "2026-12-01T06:00:00.000Z"
  },
  "meta": { "requestId": "01J...", "timezone": "Asia/Dhaka" }
}
```

- **Errors:** `400`, `401 AUTH_REQUIRED/INVALID/EXPIRED/REVOKED`,
  `403 CSRF_REJECTED`, `409 SEAT_CONFLICT`, `422 VALIDATION_FAILED`,
  `429 RATE_LIMITED`, `500`.
- **Trace:** AC-07, AC-08, AC-09, AC-17, AC-23, AC-24.

### API-B02 — List my bookings

> **Current implementation (2026-12-08):** `GET /api/v1/bookings` returns the
> authenticated passenger's own bookings, filtered by the session's `ownerId`
> and sorted by `createdAt` descending. `meta.count` is included; an empty
> list is `200` with `count: 0`. See `booking-list-api.md`.

- **Method / URL:** `GET /api/bookings` (target); `GET /api/v1/bookings` (current)
- **Purpose:** list the authenticated passenger's bookings (FR-10).
- **Auth:** Passenger; results filtered by `ownerId` server-side (BR-07).
- **Parameters:** none in v1 (no pagination/filtering).
- **Response `200`:** `data` is an array of booking summaries (same shape as
  API-B01 `data`), sorted by `createdAt` descending; `meta.count` included.
- **Errors:** `401 …`, `500`. (No `403` — this is a GET request.)
- **Trace:** AC-10, AC-16.

### API-B03 — Booking detail

> **Current implementation (2026-12-06):** `GET /api/v1/bookings/{reference}`
> returns the same public data shape as the save endpoint, with `status:
> "unpaid"`, and enforces ownership with a `{ reference, ownerId }` lookup.
> Foreign/unknown references return `404`. See `booking-detail-api.md`. Listing
> and cancellation remain unimplemented.

- **Method / URL:** `GET /api/bookings/{reference}` (target); `GET /api/v1/bookings/{reference}` (current)
- **Purpose:** full detail of one own booking (FR-11).
- **Auth:** Passenger and owner only.
- **Path parameter:** `reference` matching `^RTB-\d{8}-[A-Z2-9]{6}$`.
- **Response `200`:** same `data` shape as API-B01.
- **Foreign/unknown reference:** `404 NOT_FOUND` — do not reveal whether another
  passenger's booking exists (AS-03).
- **Errors:** `401 …`, `404 NOT_FOUND`, `422 VALIDATION_FAILED`, `500`.
- **Trace:** AC-10, AC-16. Guests cannot look up by reference (DD-12).

### API-B04 — Cancel booking
- **Method / URL:** `PATCH /api/bookings/{reference}/cancel`
- **Purpose:** cancel the entire booking and release all its seats
  (FR-12, BR-08).
- **Auth:** Passenger and owner only. Origin check applies.
- **Request body:** none. There is no partial-seat cancellation.
- **Behaviour:**
  1. Load booking by `reference` **and** `ownerId`; foreign/unknown → `404`.
  2. If already `cancelled` → `409 BOOKING_ALREADY_CANCELLED`, **no state
     change**, clear message (AC-22/BR-19).
  3. If origin-stop departure has passed (Asia/Dhaka — A-08) →
     `409 DEPARTURE_PASSED`, seats unchanged (AC-12).
  4. Otherwise, in one transaction set `status = "cancelled"`, set
     `cancelledAt`, and delete all reservations for the booking (AC-11).
- **Response `200`:**

```json
{
  "data": {
    "reference": "RTB-20261210-ABC123",
    "status": "cancelled",
    "cancelledAt": "2026-12-01T07:30:00.000Z"
  },
  "meta": { "requestId": "01J...", "timezone": "Asia/Dhaka" }
}
```

- **Errors:** `401 …`, `403 CSRF_REJECTED`, `404 NOT_FOUND`,
  `409 BOOKING_ALREADY_CANCELLED`, `409 DEPARTURE_PASSED`,
  `422 VALIDATION_FAILED`, `500`.
- **Trace:** AC-11, AC-12, AC-22. **No refund is issued** (BR-11); payment
  verification is out of v1 (§9).

### API-B05 — List a train's bookings (staff)

> **Current implementation (2026-12-09):** `GET /api/v1/bookings/train/{trainNumber}`
> returns bookings whose `trainNumber` matches, newest first, using only the
> `bookings` collection. Operator or admin session required; no aggregation,
> train lookup or passenger data. See `train-bookings-api.md`.

- **Method / URL:** `GET /api/v1/bookings/train/{trainNumber}`
- **Purpose:** staff view of tickets for one train (owner-requested 2026-12-09).
- **Auth:** operator or admin; passenger → `403`, guest → `401`.
- **Path parameter:** `trainNumber` matching the existing train-number rule;
  malformed value → `422`.
- **Response `200`:** `{ data: [booking...], meta: { count, requestId } }`,
  same public booking shape as API-B01, sorted by `createdAt` descending.
  No bookings → `200` with `data: []` and `count: 0`.
- **Errors:** `401 …`, `403 ROLE_FORBIDDEN`, `422 VALIDATION_FAILED`, `500`.
- **Trace:** owner request; no original FR/AC id.

### API-B06 — List all bookings (staff)

> **Implemented 2026-12-12:** `GET /api/v1/bookings/all` returns every booking,
> newest first, for the `/dashboard/bookings` page. No pagination. See
> `staff-bookings-page.md`.

- **Method / URL:** `GET /api/v1/bookings/all`
- **Purpose:** simple staff overview of all bookings (owner request 2026-12-12).
- **Auth:** operator or admin; passenger → `403`, guest → `401`.
- **Query / body:** none; unknown fields are ignored.
- **Response `200`:** `{ data: [booking...], meta: { count, requestId } }`,
  same public booking shape as API-B01, sorted by `createdAt` descending.
  No bookings → `200` with `data: []` and `count: 0`.
- **Errors:** `401 …`, `403 ROLE_FORBIDDEN`, `500`.
- **Trace:** owner request; no original FR/AC id.

---

## 6A. Chat module (owner-added 2026-12-10)

### API-C01 — Create chat

> **Implemented 2026-12-11:** `POST /api/v1/chats` sends the user's text to
> Gemini, saves one `chats` document and returns the reply. Passenger-only;
> no streaming yet. See `chat-api.md`.

- **Method / URL:** `POST /api/v1/chats` (`openapi.yaml` uses `/v1/chats`).
- **Auth:** session required; role must be `passenger`. Owner id is
  session-derived. Guest → `401`, other roles → `403`.
- **Body:** `{ "text": "..." }`, trimmed 1–2000 characters; else `422`.
- **Response `201`:** `{ "data": { "message": "..." }, "meta": { "requestId": "01J..." } }`.
- **Errors:** `401`, `403 ROLE_FORBIDDEN` / `403 CSRF_REJECTED`, `422`,
  `500 CHAT_NOT_CONFIGURED`, `502 AI_ERROR`.
- **Trace:** owner request 2026-12-10, `chat-api.md`, `database-design.md` §4.7.

## 7. Worked concurrency and failure examples

| Scenario | Endpoint | Expected |
| --- | --- | --- |
| Two passengers submit the same last free seat | API-B01 | One `201`; other `409 SEAT_CONFLICT`, no partial booking (AC-08). |
| Availability read before a conflict | API-S01 | Seat shown `free`; client must refresh after `409` (DD-04). |
| Repeat cancellation | API-B04 | `409 BOOKING_ALREADY_CANCELLED`; status/seats unchanged (AC-22). |
| Cancellation after origin departure | API-B04 | `409 DEPARTURE_PASSED`; seats unchanged (AC-12). |
| Token expires during booking submit | API-B01 | `401 AUTH_EXPIRED`; client redirects to login with form data preserved (AC-24). |
| Guest calls any Booking endpoint | API-B01…B04 | `401 AUTH_REQUIRED`; no booking data (AC-16). |
| Passenger requests another's reference | API-B03/B04 | `404 NOT_FOUND` (AS-03). |
| Invalid date / same origin and destination | API-T01 | `422 VALIDATION_FAILED` with field details (AC-21). |

---

## 8. Non-goals for v1 endpoints

- No `PATCH/DELETE /api/v1/trains`, `/api/stations`, `/api/seats` — train
  creation is `POST`-only in v1 (ADR-013); other inventory remains seed-only
  (BR-12/FR-14).
- No `POST /api/reservations`, no hold/release/expiry endpoint (AS-02, DD-04).
- No `GET /api/bookings?reference=...` for guests (DD-12).
- No webhook receiver, no payment provider callback, no notification endpoint.

---

## 9. FUTURE — NOT IN v1: payment verification

This section is a design placeholder only. Phase 3 requires a PRD amendment and
a new ADR before a full payment model is specified.

> **2026-12-07 implementation note:** a small owner-approved payment slice now
> exists: `POST /api/v1/payments/init`, `POST /api/v1/payments/success`
> (browser callback) and `POST /api/v1/payments/ipn` (provider callback). They
> validate with SSLCommerz and set the single `bookings.status = "paid"`. No
> `payments` collection, amount re-check or refund is added by this slice.
>
> **Implemented 2026-12-09:** `GET /api/v1/payments/agg` is a staff-only
> aggregation over `bookings` (`status: "paid"`, `seatCount` derived from
> `seatNumbers`) returning `{ data, meta }`. It previously matched the unused
> `succeeded` status and returned an empty array. Verified with 11 payments
> tests and a clean server build. See `payment-page-plan.md`.

Candidate shape (unapproved, for discussion):

- `POST /api/payments/verify` — verify a provider's result for a booking and
  record payment status.
- Body would carry a booking reference, provider identifier, provider reference
  and a signature/idempotency key.
- Response would carry a payment status, not a booking confirmation by itself.

Unresolved consistency questions (from `database-design.md` §9):
1. Is `payments.status` authoritative, or is payment state denormalized onto
   `bookings`? Two sources of truth would drift.
2. BR-10 now uses the single `status` field (`unpaid`/`paid`/`cancelled`);
   payment-specific statuses such as `awaiting_payment`/`refunded` remain a
   future decision.
3. How is verification idempotent when a provider calls back twice?
4. On a failed payment, are reservations released or held?
5. On cancellation, is a refund requested before or after seats are released?

No decision is implied by this section.

---

## 10. API design decisions (confirmed 2026-12-01)

All six decisions below were accepted by the owner and are encoded in
`openapi.yaml`. They are recorded here for rationale and traceability.

| ID | Decision in this spec | Rationale | Alternative |
| --- | --- | --- | --- |
| AS-01 | Clients send `seatNumbers`; server resolves to internal ObjectIds. | Keeps ObjectIds internal (`database-design.md` §2); human-readable list. | Send seat ObjectIds — exposes internals. |
| AS-02 | No standalone reservation endpoints; reservations are created inside `POST /api/bookings`. | ADR-004 + DD-04 (no holds). | Hold/release endpoints — reverses accepted decision. |
| AS-03 | Foreign/unknown booking references return `404`, not `403`. | Avoids revealing that another passenger's booking exists (BR-07, DD-12). | `403` is more explicit but leaks existence. |
| AS-04 | Trains identified publicly by `trainNumber`, not ObjectId. | ObjectIds are internal; DD-07 makes `number` unique. | `/trains/{id}` — exposes internals. |
| AS-05 | Seat number format is 1–3 digits (confirmed 2026-12-01). | Numbered list (AMB-02); no coaches (DD-01). | Any non-empty string; weaker validation. |
| AS-06 | Better Auth session cookie name, flags and lifetime are configuration-owned and verified at implementation. | ADR-009 supersedes ADR-003; no fixed `rtb_session` value remains. | Changing them later requires a documented update. |

---

## 11. Traceability

- PRD: FR-01…FR-20, BR-01…BR-20, AC-01…AC-24 as listed per endpoint.
- Architecture: §6 module boundaries — routes/controllers delegate to services;
  no business logic in controllers.
- Database design: collections and invariants in §4/§8.
- ADRs: 003 (auth/CSRF), 004 (booking transaction), 005 (revised: `express-validator`/native driver),
  006 (dates), 007 (reference), 008 (no integrations).
- Open product item: **UD-07** — only FR-05/FR-06 minimum fields are exposed;
  do not add speculative fields.

## 12. Approval

Approved by the owner on 2026-12-01 after an endpoint-by-endpoint cross-check
with `openapi.yaml`. All 10 endpoints, their parameters/bodies, response
envelopes, error codes, cookie attributes and schemas agree. AS-01…AS-06 are
confirmed. Version 1.1 adds the security-review amendment: Origin required on
state-changing requests, 16 KB body limit, rate-limit values and
`429 RATE_LIMITED`; the amendment must be reflected in `openapi.yaml` before
implementation. No endpoint has been implemented. Payment verification remains
a future placeholder (§9) with no OpenAPI path.
