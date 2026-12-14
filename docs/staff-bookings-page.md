# Staff bookings page — all bookings

> **Status: Implemented (2026-12-12).** Governing: `../AGENTS.md`,
> `api-specification.md` API-B06, ADR-009 (Better Auth session), ADR-012
> (role-based route guards).

## 1. Scope

Owner request (2026-12-12): a simple `/dashboard/bookings` page that operator
and admin can use to see **all** bookings in one table. No pagination, no
filtering, no sorting controls and no cancellation. The existing per-train
`/dashboard/trains/[number]/tickets` page (API-B05) is unchanged.

## 2. Endpoint — API-B06

- **Method / URL:** `GET /api/v1/bookings/all`
- **Auth:** operator or admin session. Guest → `401 AUTH_REQUIRED`;
  passenger → `403 ROLE_FORBIDDEN`. Ownership is never taken from the client.
- **Query / body:** none. Unknown fields are ignored, not trusted.
- **Database:** `find({}, { projection: { _id: 0 } })`, sorted by `createdAt`
  descending. There is deliberately **no** `limit` or `skip` (no pagination).
- **Response `200`:** `{ "data": [...], "meta": { "count": n, "requestId": "..." } }`
  using the same public booking shape as API-B01. No bookings → `200` with
  `data: []` and `count: 0`, never `404`.
- **Errors:** `401`, `403`, `500` (generic message; details logged internally).
  Read-only, so no Origin check and no rate limit.
- **Routing:** registered before `GET /:reference` so `all` is never treated
  as a booking reference.

## 3. Client

- `api/bookings.ts`: `loadAllBookings(cookieHeader)` forwards the session cookie
  and reuses the existing `parseBookingsList` response validator.
- `app/dashboard/bookings/page.tsx`: Server Component. Calls
  `requireRole(["operator", "admin"])`, reads cookies, loads all bookings and
  renders a table with Reference, Train, Journey date, Class, Seats and Status,
  plus error and empty states.
- `components/dashboard/sidebar.tsx`: "Bookings" is now a real staff link and
  is removed from the *Planned* list.
- `components/dashboard/booking-list.tsx`: presentational component that takes
  `bookings` and `pagination` as props and renders the table plus a small page
  summary. Pagination is **prepared only**: `loadAllBookings` accepts `page`
  and `pageSize`, sends them as query parameters and returns one-page
  `pagination` info (`page: 1`, `pageSize: number of rows`, `totalPages: 1`)
  because the server still returns every booking. No page controls exist yet.

## 4. Verification

- Server: `typecheck` and Supertest cases (operator, admin, empty, 403, 401).
- Client: `typecheck`, API-client tests, page tests and sidebar tests.
