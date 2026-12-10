# Booking detail API — owner-only read

> **Status: Accepted 2026-12-06.** Governing: `../AGENTS.md`, `api-specification.md`
> API-B03, `booking-unpaid-api.md`, ADR-009 (Better Auth session).

## 1. Scope

Add `GET /api/v1/bookings/{reference}` so a passenger can reload one saved
booking by its human-readable reference. This is needed by the payment review
page; the page must not trust booking data supplied by the browser.

Only **read-one** is implemented here. List-my-bookings, cancellation and any
payment action stay unimplemented. No client change in this operation.

## 2. Endpoint

- **Method / URL:** `GET /api/v1/bookings/{reference}` (the target contract uses
  `/api/bookings/{reference}`; the app mounts its router under `/api/v1`).
- **Auth:** logged-in passenger. The owner id comes from the server session.
- **Path parameter:** `reference` matching `^RTB-\d{8}-[A-Z2-9]{6}$`; a bad
  format returns `422 VALIDATION_FAILED` before the database is queried.
- **Query/body:** none. Unknown fields are ignored.
- **Lookup:** `findOne({ reference, ownerId })` with a projection that excludes
  `_id`, so the internal id is never serialized (ADR-007).

## 3. Responses

Success `200`:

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

This is the same public shape the save endpoint returns. Timestamps are ISO
UTC strings; `journeyDate` remains an Asia/Dhaka calendar-date string.

Errors:
- `401 AUTH_REQUIRED` — no session.
- `403 ROLE_FORBIDDEN` — session exists but is not a passenger.
- `404 NOT_FOUND` — unknown reference **or** a booking owned by someone else.
  Both cases look identical so the API does not reveal another passenger's
  booking (AS-03).
- `422 VALIDATION_FAILED` — malformed reference.
- `500` — genuine fault; generic message, details logged server-side.

No Origin check or rate limit on this GET (state-changing endpoints only).

## 4. Files

1. This spec, `docs/README.md`, `booking-unpaid-api.md`, API-B03 in
   `api-specification.md`, and the GET path in `openapi.yaml`.
2. Add a read function to `booking.service.ts`, a handler to
   `booking.controller.ts` and a validated `GET /:reference` route. No new file,
   no new dependency: this extends the existing four-file `booking` module.
3. Supertest cases: owner reads own booking; foreign/unknown → `404`;
   unauthenticated → `401`; bad format → `422`.
