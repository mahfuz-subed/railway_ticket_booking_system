# Booking save API — status `unpaid`

> **Status: Accepted scope amendment (2026-12-06).** Governing: `../AGENTS.md`
> §1 and §9, ADR-007, ADR-009, `api-specification.md` API-B01,
> `database-design.md` §4.5.

## 1. Scope

Add a `POST /api/v1/bookings` that saves booking information with
`status: "unpaid"`. It was built backend-only first; the booking form now calls
it (`booking-client-wiring.md`, 2026-12-06).

This is the first, small slice of API-B01. It deliberately does **not**:
- check that the train or journey date exists, or that departure is in the future;
- derive a fare;
- create `seat_reservations`, use a MongoDB transaction, or enforce
  double-booking prevention;
- provide list, detail or cancellation endpoints;
- touch payments.

A passenger can reload one saved booking by reference through
`GET /api/v1/bookings/{reference}` (`booking-detail-api.md`, 2026-12-06). The
full API-B01 design in `api-specification.md` §6 remains the target for a later
operation. This endpoint only persists the supplied journey details under a
server-owned identity and status. The client currently generates seat numbers
`1..N` from a count because seat selection does not exist yet; this is a
temporary measure documented in `booking-client-wiring.md`.

## 2. Why the docs changed

`PRD.md` BR-10 and `database-design.md` §4.5 previously allowed only
`confirmed`/`cancelled` booking statuses, and §9 kept payment-related status out
of v1. This amendment adds `unpaid` as the value **written at creation** so a
booking can be saved before payment exists. It adds no payment field, no payment
endpoint and no change to seat behaviour. All open payment questions in
`database-design.md` §9 stay open.

## 3. Endpoint

`POST /api/v1/bookings` (the app mounts the API router under `/api/v1`; the
target contract in `api-specification.md` uses `/api/bookings`).

- **Auth:** logged-in passenger. The owner id is taken from the Better Auth
  session, never from the request body.
- **Origin check:** required (`403 CSRF_REJECTED` otherwise).
- **Rate limit:** 10 requests/hour (per `security-and-risk-analysis.md`).

Request body — only these fields are read:

```json
{
  "trainNumber": "T101",
  "journeyDate": "2026-12-10",
  "class": "AC",
  "seatNumbers": ["11", "13"]
}
```

Validation:
- `trainNumber`: `^(?:[A-Z][0-9]{2,5}|[0-9]{2,5})$`. Both `T101` and legacy
  numeric-only numbers such as `701`, `703`, `709` are accepted (amended
  2026-12-07). Train creation keeps its stricter `^[A-Z][0-9]{2,5}$` rule; this
  change only affects booking input.
- `journeyDate`: `YYYY-MM-DD` calendar-date string (Asia/Dhaka); future-date
  checking is deferred with the full API-B01 implementation.
- `class`: `AC` or `NON_AC`.
- `seatNumbers`: 1–6 unique numeric strings.

Client-supplied `status`, `ownerId`, `reference`, `fare` or any other unknown
field is ignored, never inserted.

Server-derived fields: `ownerId` (session user id string), `reference`
(`RTB-YYYYMMDD-XXXXXX` per ADR-007, with bounded retry on the unique index),
`status` (always `unpaid`), `createdAt` and `updatedAt` (UTC instants).

Success `201`: `Location: /api/v1/bookings/{reference}` and

```json
{
  "data": {
    "reference": "RTB-20261210-ABC234",
    "status": "unpaid",
    "trainNumber": "T101",
    "journeyDate": "2026-12-10",
    "class": "AC",
    "seatNumbers": ["11", "13"],
    "createdAt": "2026-12-06T06:00:00.000Z",
    "updatedAt": "2026-12-06T06:00:00.000Z"
  },
  "meta": { "requestId": "01J..." }
}
```

Errors: `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `403 CSRF_REJECTED`,
`422 VALIDATION_FAILED`, `429 RATE_LIMITED`, `500`. There is no `409
SEAT_CONFLICT` yet because no reservations are created.

## 4. Data-model change

Store a document in `bookings` with a unique index on `reference` and an index
on `{ ownerId: 1, createdAt: -1 }`. `ownerId` holds the Better Auth user id
string (the runtime session id), not an ObjectId. `database-design.md` and
`PRD.md` are amended in the same change as this code.

## 5. Files

1. This spec plus the doc amendments (`README.md`, `PRD.md`,
   `database-design.md`, `api-specification.md`, `openapi.yaml`).
2. New `server/src/modules/booking/` module: `model`, `service`, `controller`,
   `route` (four-file pattern of `train`/`payments`).
3. Mount the router in `server/src/routes/index.ts`; handle `BookingError` in
   the centralized error handler; add the two indexes at startup.
4. One Supertest happy-path test including server-derived-field assertions.

No new dependency. No client change.
