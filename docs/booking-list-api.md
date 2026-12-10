# Booking list API — passenger's own bookings

> **Status: Accepted plan (2026-12-08).** Governing: `../AGENTS.md`,
> `api-specification.md` API-B02, `booking-unpaid-api.md`,
> `booking-detail-api.md`, ADR-009 (Better Auth session), ADR-005 (native
> MongoDB driver + express-validator).

## 1. Scope

Add `GET /api/v1/bookings` so a passenger can load **their own** bookings for
the `/bookings` page. This implements the API-B02 target in
`api-specification.md`. Only list-read is added here: no pagination, no
filtering, no change to the detail endpoint and no cancellation.

The client page will fetch and log the result in a later operation. Rendering
the list stays out of scope until then.

## 2. Endpoint

- **Method / URL:** `GET /api/v1/bookings` (the target contract uses
  `/api/bookings`; the app mounts its router under `/api/v1`).
- **Auth:** logged-in passenger. The owner id comes from
  `authSession.getSessionActor(req)`, never from a query parameter, body or
  header supplied by the browser. A hidden UI is not access control.
- **Query/body:** none in v1. Unknown fields are ignored, not trusted.
- **Database:** `find({ ownerId }, { projection: { _id: 0 } })`, sorted by
  `createdAt` descending. Each document is mapped with the existing
  `toCreatedBooking` helper so the public shape matches create/detail and
  `_id` is never serialized.

## 3. Responses

Success `200`:

```json
{
  "data": [
    {
      "reference": "RTB-20261210-ABC234",
      "status": "paid",
      "trainNumber": "T101",
      "journeyDate": "2026-12-10",
      "class": "AC",
      "seatNumbers": ["11", "13"],
      "createdAt": "2026-12-06T06:00:00.000Z",
      "updatedAt": "2026-12-07T09:00:00.000Z"
    }
  ],
  "meta": { "count": 1, "requestId": "01J..." }
}
```

No bookings is `200` with `"data": []` and `"meta.count": 0` — **not** `404`.
Timestamps are ISO UTC strings; `journeyDate` stays an Asia/Dhaka calendar-date
string.

Errors:

- `401 AUTH_REQUIRED` — no session.
- `403 ROLE_FORBIDDEN` — session exists but is not a passenger.
- `500` — genuine fault; generic message to the client, details logged
  server-side.

No Origin check or rate limit on this GET (state-changing endpoints only).

## 4. Files

1. This spec, `docs/README.md`, the API-B02 note in `api-specification.md`,
   and the GET path in `openapi.yaml` (contract updated in the same change as
   the code).
2. Extend the existing four-file `booking` module: a read function in
   `booking.service.ts`, a handler in `booking.controller.ts`, and `GET /`
   registered before `GET /:reference` in `booking.route.ts`. No new file and
   no new dependency.
3. Supertest cases: only the caller's bookings are returned; newest first;
   empty list; unauthenticated → `401`; non-passenger → `403`.

## 5. Verification before done

- API contract (`api-specification.md`, `openapi.yaml`) matches the code.
- Supertest cases above pass; server `typecheck`, `test` and `build` are run.
- No other passenger's `ownerId`, `_id` or booking appears in the response.
