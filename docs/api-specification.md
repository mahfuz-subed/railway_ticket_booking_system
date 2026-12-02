# REST API Specification — Railway Ticket Booking System

> **Status: FINAL — approved 2026-12-01. No endpoint implementation.**
> Derived from `PRD.md` v1.1 (FINAL), `architecture.md` v1.0 (FINAL),
> `database-design.md` v1.0 (FINAL) and accepted ADR-003/004/005/006/007/008.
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
| Auth | API-A01 | `POST /api/auth/register` | Public | FR-01 |
| Auth | API-A02 | `POST /api/auth/login` | Public | FR-02 |
| Auth | API-A03 | `POST /api/auth/logout` | Passenger | FR-03 |
| Train | API-T01 | `GET /api/trains?origin=&destination=&date=` | Public (Guest) | FR-04, FR-05, FR-17 |
| Train | API-T02 | `GET /api/trains/{trainNumber}` | Public (Guest) | FR-06 |
| Seat | API-S01 | `GET /api/trains/{trainNumber}/availability?date=&class=` | Public (Guest) | FR-07 |
| Booking | API-B01 | `POST /api/bookings` | Passenger | FR-08, FR-09, FR-15 |
| Booking | API-B02 | `GET /api/bookings` | Passenger | FR-10 |
| Booking | API-B03 | `GET /api/bookings/{reference}` | Passenger (owner) | FR-11 |
| Booking | API-B04 | `PATCH /api/bookings/{reference}/cancel` | Passenger (owner) | FR-12, FR-18 |

**Explicitly absent in v1:** payment endpoints, admin/inventory-mutation
endpoints, seat-hold/reservation-management endpoints, guest booking lookup,
password reset, and email verification.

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
  attempts/15 min/IP on register and login; 10 requests/hour/user+IP on booking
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
- **Never** return stack traces, MongoDB errors, provider errors or user data
  in `message` (NFR-09, AC-13).

### 2.4 Standard codes

| HTTP | `error.code` | When |
| --- | --- | --- |
| 400 | `MALFORMED_JSON` | Body is not valid JSON. |
| 401 | `AUTH_REQUIRED` | No cookie on a protected endpoint. |
| 401 | `AUTH_INVALID` | Malformed/bad-signature token. |
| 401 | `AUTH_EXPIRED` | Token past expiry → client redirects to login (FR-20). |
| 401 | `AUTH_REVOKED` | `tokenVersion` mismatch after logout. |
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
`Set-Cookie` on successful register/login:

```
rtb_session=<signed JWT>; HttpOnly; SameSite=Lax; Path=/api; Max-Age=3600; Secure   # Secure in production only
```

Logout clears the cookie **and** increments `users.tokenVersion` (ADR-003).

---

## 3. Auth module

### API-A01 — Register
- **Method / URL:** `POST /api/auth/register`
- **Purpose:** create a passenger account (FR-01).
- **Auth:** public. Origin check applies.
- **Request body:**
  `{"email":"passenger@example.com","password":"atLeast8Chars"}`
- **Validation:** `email` valid format, ≤254 chars, trimmed/lowercased;
  `password` ≥8 chars (BR-06, AC-19); unknown fields ignored.
- **Behaviour:** hash with scrypt (ADR-003); DB enforces case-insensitive
  uniqueness (DD-11). Sets session cookie on success.
- **Response `201`:**
  `data: { "email": "passenger@example.com", "createdAt": "2026-12-01T06:00:00.000Z" }`
- **Errors:** `400 MALFORMED_JSON`, `403 CSRF_REJECTED`, `409 EMAIL_TAKEN`,
  `422 VALIDATION_FAILED`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.
- **Trace:** AC-01, AC-02, AC-19.

### API-A02 — Login
- **Method / URL:** `POST /api/auth/login`
- **Purpose:** authenticate and issue JWT cookie (FR-02).
- **Auth:** public. Origin check applies.
- **Request body:** `{"email":"...","password":"..."}`
- **Validation:** required fields; no password-length check here (a valid short
  password simply fails authentication).
- **Response `200`:**
  `data: { "email": "...", "expiresAt": "2026-12-01T07:00:00.000Z" }` plus
  `Set-Cookie`.
- **Errors:** `400`, `401 AUTH_INVALID` (generic "Invalid credentials"), `403`,
  `422`, `429 RATE_LIMITED`, `500`. Do not reveal whether an email is registered.
- **Trace:** AC-03.

### API-A03 — Logout
- **Method / URL:** `POST /api/auth/logout`
- **Purpose:** invalidate token server-side (FR-03).
- **Auth:** Passenger; cookie required.
- **Request body:** none.
- **Behaviour:** increment `users.tokenVersion`, clear cookie. The old token is
  rejected even if the browser still holds it (AC-03).
- **Response `204`** with no body.
- **Errors:** `401 AUTH_REQUIRED`, `401 AUTH_INVALID`, `401 AUTH_EXPIRED`,
  `401 AUTH_REVOKED`, `403 CSRF_REJECTED`, `500`.
- **Trace:** AC-03, ADR-003.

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
- **Method / URL:** `POST /api/bookings`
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
    "status": "confirmed",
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
- **Method / URL:** `GET /api/bookings`
- **Purpose:** list the authenticated passenger's bookings (FR-10).
- **Auth:** Passenger; results filtered by `ownerId` server-side (BR-07).
- **Parameters:** none in v1 (no pagination/filtering).
- **Response `200`:** `data` is an array of booking summaries (same shape as
  API-B01 `data`), sorted by `createdAt` descending; `meta.count` included.
- **Errors:** `401 …`, `500`. (No `403` — this is a GET request.)
- **Trace:** AC-10, AC-16.

### API-B03 — Booking detail
- **Method / URL:** `GET /api/bookings/{reference}`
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

---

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

- No `POST/PATCH/DELETE /api/trains`, `/api/stations`, `/api/seats` — inventory
  is seed-only (BR-12/FR-14).
- No `POST /api/reservations`, no hold/release/expiry endpoint (AS-02, DD-04).
- No `GET /api/bookings?reference=...` for guests (DD-12).
- No webhook receiver, no payment provider callback, no notification endpoint.

---

## 9. FUTURE — NOT IN v1: payment verification

This section is a design placeholder only. **No payment endpoint appears in
`openapi.yaml`; no field, status or collection exists in v1** (BR-11, C-02,
DD-05, ADR-008). Phase 3 requires a PRD amendment and a new ADR before any of
this is specified or implemented.

Candidate shape (unapproved, for discussion):

- `POST /api/payments/verify` — verify a provider's result for a booking and
  record payment status.
- Body would carry a booking reference, provider identifier, provider reference
  and a signature/idempotency key.
- Response would carry a payment status, not a booking confirmation by itself.

Unresolved consistency questions (from `database-design.md` §9):
1. Is `payments.status` authoritative, or is payment state denormalized onto
   `bookings`? Two sources of truth would drift.
2. BR-10 currently permits only `confirmed`/`cancelled`; a payment-aware flow
   needs statuses such as `awaiting_payment`/`refunded` — PRD amendment required.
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
| AS-06 | Cookie name `rtb_session`, `Max-Age=3600`. | ADR-003 approved bounded lifetime; name not previously fixed. | Different name/lifetime — update ADR-003. |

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
