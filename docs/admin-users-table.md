# Admin user management table — spec and plan

> **Status: Accepted — owner approved 2026-12-05. Implementation proceeds one
> operation at a time.** This supersedes the single-email role form in
> `admin-dashboard.md` §3 once approved; the dashboard layout and sidebar stay
> unchanged. Governing rules: `../AGENTS.md` §3.6/§4/§5, ADR-009, ADR-010,
> ADR-011 (accepted and implemented).

## 1. What changes

The role page becomes a **user management page**:

- a small stats row showing how many users exist and how many are in each role;
- a table of accounts with name, email, role, join date and a role selector on
  each row;
- changing a selector calls the existing privileged role-change endpoint.

The page keeps the route `/dashboard/roles` so the existing sidebar link still
works. Its heading becomes **User management**. The dashboard itself remains
**unprotected in the UI**, as requested; both API calls still refuse non-admins.

## 2. Backend: one new endpoint

`GET /api/v1/admin/users`

- **Auth:** session cookie required; actor's session-derived role must be
  `admin`. Same session helper and service rule as ADR-010. `GET` needs no Origin
  check; the global rate limit applies.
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
  `createdAt`); `_id` is never returned (AS-01/AS-04). Sorted by `createdAt`
  descending. Unknown stored role values are displayed as `passenger`.
  No pagination — v1 is a local demo with a few dozen accounts.
- **Errors:** `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `429 RATE_LIMITED`,
  `500`.
- Reuse the existing `admin` module files. No new dependency, no new collection.

The role-change endpoint `PATCH /api/v1/admin/users/role` stays as it is; the
table sends the row's email and the chosen role to it.

## 3. Frontend

- `client/api/admin.ts`: add `listUsers()` with response validation at the
  boundary, next to the existing `changeUserRole()`.
- Replace `role-assignment-form.tsx` with a colocated users table component.
  Use shadcn `Table` and `Badge`; verify with `shadcn add --dry-run` that no new
  dependency is required before adding them.
- Stats row: **Total users**, **Passengers**, **Operators**, **Admins**,
  computed from the fetched list.
- Each row: name, email, role pill, joined date, and a labelled role selector
  (`Make passenger / operator / admin`). On change, call `changeUserRole()` and
  update only that row after a successful response; show an inline error if the
  server refuses (for example self-change or non-admin).
- Loading, empty and fetch-error states are rendered as text, not blank space.
- Data fetching stays in the API client module; components only render and
  handle events.

## 4. Out of scope here

- No admin plugin, no `inferAdditionalFields` change, and no role chosen at
  signup. New accounts remain `passenger` (ADR-009).
- No Bearer tokens and no Next.js route handlers — our browser uses the httpOnly
  cookie exactly as in ADR-001/ADR-009. This differs from the mentor's project,
  which uses a Bearer token from a Next.js server action.
- No user deletion, banning, search backend, pagination, or UI protection.

## 5. Verification before it is called done

- Supertest: `200` with `meta.count`, `401`, `403` for a passenger, and a test
  that `_id` is never serialized.
- RTL: stats counts match the rows; all three role choices render; changing a
  row calls `changeUserRole` and updates that row; a refused change shows the
  error.
- `typecheck`, `lint`, `test`, `build` in both packages.

## 6. Planned implementation operations (one at a time)

1. Approve this spec and ADR-011; update `api-specification.md` and
   `openapi.yaml` with the new endpoint.
2. Add `GET /api/v1/admin/users` to the admin module + Supertest tests.
3. Add `listUsers()` to the client API module + its unit tests.
4. Add the table/stats UI with shadcn components + RTL tests.
5. Final doc sync and full verification.

All five steps are complete: contract, list endpoint, client API module, table
UI, and final doc sync/verification.
