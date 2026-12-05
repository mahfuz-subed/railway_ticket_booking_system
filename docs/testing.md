# Testing — Railway Ticket Booking System

> **Status: created 2026-12-05.** Describes the current test setup and what is
> covered so far. Governing rules: `../AGENTS.md` §6.

## 1. Tools and commands

One runner per package: **Vitest**. Supertest is used for Express API tests and
React Testing Library for component behavior.

| Command | Client | Server |
| --- | --- | --- |
| Run once | `npm test` | `npm test` |
| Watch | `npm run test:watch` | `npm run test:watch` |
| Type check | `npm run typecheck` | `npm run typecheck` |
| Lint | `npm run lint` | `npm run lint` |

Tests are deterministic and isolated: no external network calls, no real
database for unit/API tests, and no `.only` / `.skip`.

## 2. Client tests

- `app/login/page.test.tsx`, `app/register/page.test.tsx` — validation and auth
  flow messages, with `@/api/auth` and `next/navigation` mocked.
- `components/journey-notices.test.tsx` — informational notices.
- `components/dashboard/sidebar.test.tsx` — navigation links, planned entries
  and active-page marker (`usePathname` mocked).
- `app/dashboard/roles/user-management-panel.test.tsx` — user counts, rows and
  per-row role changes from the table, plus server refusal feedback (`@/api/admin`
  mocked).
- `api/admin.test.ts` — request shape, response validation and error mapping
  (`fetch` stubbed).
- `lib/server-auth.test.ts` — session parsing, cookie forwarding and redirects
  (`next/headers`, `next/navigation` and `fetch` mocked).
- `app/dashboard/operator/page.test.tsx` — operator role check and placeholder
  content.
- `lib/role-destination.test.ts` — role-to-destination mapping, including the
  no-role fallback to `/login`.
- `app/login/page.test.tsx`, `app/register/page.test.tsx` — role-based redirects
  after authentication (`@/api/auth` mocked).
- `components/dashboard/train-form.test.tsx` — stop add/remove, local preview,
  station validation and no fetch call (`fetch` stubbed).
- `app/dashboard/trains/page.test.tsx` — operator role guard and form rendering.

## 3. Server tests

- `src/auth.test.ts` — Better Auth session lookup and signup validation.
- `src/modules/admin/admin.service.test.ts` — role rules: non-admin rejected,
  invalid role rejected, self-change rejected, missing account, idempotent
  update. The `usersCollection` in `admin.model.ts` is mocked.
- `src/modules/admin/admin.api.test.ts` — Supertest cases for `200`, `401`, `403
  ROLE_FORBIDDEN`, `403 CSRF_REJECTED`, `404`, `422` and self-change `409`.
  Session lookup and the model collection are mocked; `app.ts` is imported after
  test-only environment variables are set.

## 4. Current verification status (2026-12-05)

| Check | Client | Server |
| --- | --- | --- |
| Typecheck | Pass | Pass |
| Tests | 45 passed (12 files) | 21 passed (3 files) |
| Lint | **2 pre-existing errors** in `components/site-header.tsx:65` and `components/site/train-search-form.tsx:25` | 0 errors; 2 pre-existing `no-console` warnings in `src/config/db.ts` |
| Build | Pass | Pass |

The client lint errors are in files outside the admin-dashboard work and remain
unfixed; a separate cleanup operation is needed before the full check suite is
green.

## 5. Still to cover

Booking service rules, seat concurrency, date/timezone behavior and the full
RTL booking flow are not yet implemented/tested. They are required by the v1
roadmap before release; this document will be updated as they land.
