# Train bookings API — staff lookup by train number

> **Status: Implemented (2026-12-09).** Governing: `../AGENTS.md`,
> `api-specification.md` API-B05, ADR-009 (Better Auth session), ADR-005
> (native MongoDB driver + express-validator).

## 1. Scope

A staff-only GET endpoint lets the tickets page show the bookings recorded
for a particular train. It is an owner-requested staff view, not part of the
original passenger requirements (FR-10/FR-11).

**Only the `bookings` collection is read.** No join, no aggregation, no train
existence check, and no passenger/account data — those are deferred.

## 2. Endpoint

- **Method / URL:** `GET /api/v1/bookings/train/{trainNumber}`
- **Auth:** logged-in **operator or admin**. The role comes from
  `authSession.getSessionActor(req)`; hiding a UI link is not access control.
  Passengers receive `403`.
- **Path parameter:** `trainNumber`, matching the existing train-number rule
  (`T101` or legacy `701`); it is trimmed and uppercased before the query, so
  `t101` also works. Malformed values return `422` before the database is
  queried. A number with no bookings is `200` with an empty array.
- **Query/body:** none. Unknown fields are ignored.
- **Database:** `find({ trainNumber }, { projection: { _id: 0 } })` sorted by
  `createdAt` descending, mapped through the existing `toCreatedBooking`
  helper. `ownerId` is never serialized.

The route is registered before `GET /:reference` so the two-segment path is
unambiguous.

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

Errors: `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `422 VALIDATION_FAILED`,
`500` (generic message, details logged server-side). No Origin check or rate
limit on this GET.

## 4. Files

1. This spec, `docs/README.md`, API-B05 in `api-specification.md`, and the new
   path in `openapi.yaml`.
2. Extend the existing four-file `booking` module only where needed:
   `booking.service.ts` (read function), `booking.controller.ts` (handler),
   `booking.route.ts` (validated route), and `booking.api.test.ts` (Supertest).
   No model change — `bookings.trainNumber` already exists.
3. Client: `client/api/bookings.ts` gets a dedicated helper with cookie
   forwarding; the tickets page renders the result in a table.

## 5. Verification (2026-12-09)

- Supertest (16 booking tests): staff sees the requested train's bookings
  (lowercase input normalised); empty list; passenger → `403`; guest → `401`;
  bad train number → `422`.
- Client: the tickets page requires an operator/admin session, shows the
  table, and shows empty and error states; 94 client tests pass.
- Server: full suite 67 tests pass, `typecheck` and `build` pass. The default
  10-second hook timeout is intermittent while the test DB connects; tests
  were verified with `--hookTimeout=60000`.
- Client `typecheck` and `build` pass.
