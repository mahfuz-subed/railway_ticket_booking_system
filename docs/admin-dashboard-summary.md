# Admin dashboard summary — booking counts by status

> **Status: Implemented (server + client, 2026-12-10).** Governing: `../AGENTS.md` §3.3/§3.6/§4/§5,
> `api-specification.md` API-ADM03, ADR-009 (session roles), ADR-005 (native
> MongoDB driver).

## 1. Scope

An admin-only endpoint supplies booking status counts for the admin overview
at `/dashboard`. The server endpoint was added first, then the owner asked for
the client wiring: the overview now fetches and displays the counts.

No payment amounts, user counts, train counts or joined collections. Only the
`bookings` collection is read, with a short two-stage aggregation.

## 2. Endpoint

- **Method / URL:** `GET /api/v1/admin/users/summary` (`openapi.yaml` uses
  `/v1/admin/users/summary` because its `servers.url` is `/api`). The admin
  router is already mounted at `/admin/users`; no mount change is needed.
- **Auth:** session required; the actor's session-derived role must be
  `admin`. Guest → `401`, other roles → `403`. `GET` needs no Origin check.
- **Query/body:** none; unknown fields are ignored.

## 3. Pipeline and mapping

```js
[
  { $group: { _id: "$status", count: { $sum: 1 } } },
  {
    $group: {
      _id: null,
      total: { $sum: "$count" },
      statuses: { $push: { status: "$_id", count: "$count" } },
    },
  },
]
```

The service maps the returned status list into explicit fields, defaulting
`unpaid`, `paid` and `cancelled` to `0`. Unknown statuses are ignored in the
named fields but still counted in `totalBookings`.

## 4. Response

Success `200`:

```json
{
  "data": {
    "totalBookings": 6,
    "unpaid": 3,
    "paid": 2,
    "cancelled": 1
  },
  "meta": { "requestId": "01J..." }
}
```

An empty collection returns all zeros. Errors: `401 AUTH_REQUIRED`,
`403 ROLE_FORBIDDEN`, `500` (generic message, details logged server-side).

## 5. Files and verification

- Reuses the existing four-file `admin` module: `admin.model.ts` (result type),
  `admin.service.ts` (aggregation and mapping), `admin.controller.ts`,
  `admin.routes.ts`, and `admin.api.test.ts`. No new dependency, no schema
  change.
- Client: `client/api/admin.ts` gets `loadAdminSummary(cookieHeader)` with
  response validation at the boundary. The `/dashboard` Server Component
  calls it only for an admin session, forwarding the request cookie, and
  renders four labelled counts above the overview links. Other roles make no
  extra request. A failed load shows a short error instead of false zeros.
- Verification (2026-12-10): the 14 admin API tests pass (counts, empty
  collection, `401`, `403`); server `typecheck` and `build` pass.
- Full server suite: 74/75 pass. The single failure is in the unrelated
  payments agg test — `payments.route.ts` was changed after the earlier fix to
  a `$lookup` pipeline for owner name/email, while that test still expects the
  `status: "paid"` / `seatCount` pipeline. Reconciliation is a separate
  operation.
- Client verification (2026-12-10): the admin API helper tests and the four
  dashboard-overview tests pass; full client suite 98 tests pass; client
  `typecheck` and `build` pass. `/dashboard` remains a dynamic route because
  the guard and the admin fetch read cookies.
