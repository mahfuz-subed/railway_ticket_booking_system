# Admin dashboard — scoped UI addition

> **Status:** Accepted scope amendment, owner request 2026-12-04.
> **Governs:** `../AGENTS.md` (rules and incremental approval), ADR-009 (three
> roles), `PRD.md` §2, `api-specification.md` §3 (Better Auth owns auth).
> This amends only the pages listed here. All other v1 exclusions in `PRD.md` §8
> and `ui-ux-plan.md` §2.3 remain in force. Code is written one operation at a
> time under the Incremental Development Rules in `../AGENTS.md`.
> **Accepted change 2026-12-05:** §3's single-email form is to be replaced by a
> user-count table with per-row role selection. See `admin-users-table.md` and
> ADR-011; implementation proceeds one operation at a time.
> **Accepted change 2026-12-05:** role-filtered sidebar links and server-checked
> route guards are implemented. See `role-based-dashboard.md` and ADR-012.

## 1. Scope

Two client pages share a layout that is **not protected yet**:

| Path | Purpose |
| --- | --- |
| `/dashboard` | Overview with links to the admin pages. |
| `/dashboard/roles` | Assign one of `passenger`, `operator`, `admin` to an account. |

The layout is deliberately reachable by every visitor for now. Adding a guard
and server-side admin authorization is a later operation, not part of this one.
The existing root header and footer in `client/app/layout.tsx` stay unchanged.

## 2. Layout and navigation

- A sidebar inside the dashboard route renders the navigation for admin work.
- Working links: **Overview** (`/dashboard`), **Role assignment**
  (`/dashboard/roles`).
- Planned, non-navigable entries: Trains, Routes, Schedules, Fares, Seats and
  Bookings. They are shown as disabled/"Planned" text, not as links, so no link
  points at a route that does not exist yet.
- The active page is marked with `aria-current="page"` for assistive technology.
- Styling uses the existing Tailwind tokens and shadcn components from
  `client/components/ui/` (`Card`, `Input`, `Label`, `Select`, `Button`). No new
  dependency, icon library or global CSS class is added.

## 3. Role assignment page — current behavior

The single-email form has been replaced by the user management table specified
in `admin-users-table.md`. The page at `/dashboard/roles` now shows:

- four counts: total users and how many are passengers, operators and admins;
- a table of accounts with name, email, role pill, join date and a per-row role
  selector offering exactly the three ADR-009 values;
- loading, empty and error states.

Changing a row's selector calls `PATCH /api/v1/admin/users/role` through the
client API module; the browser never decides the actor's role. The page states
that an admin session is required for the change to succeed.

## 4. Known gap and follow-up operations

ADR-010 and ADR-011 are accepted and implemented: the role-change endpoint and
`GET /api/v1/admin/users` both derive the actor from the session and require
`admin`. The dashboard itself is now guarded by a server-checked session role
(ADR-012); links shown in the sidebar depend on that verified role.

## 5. Out of scope here

- Operator/station-staff console and inventory-management screens (`ui-ux-plan.md`
  P-F01, P-F02, P-F04).
- Any UI protection of `/dashboard` or client-side role gating. Server-side
  authorization on the two admin endpoints is implemented.
- Payments, notifications and any new dependency. Inventory CRUD and user
  deletion/banning remain out of scope.

## 6. Verification for the implementation operations

- React Testing Library: the sidebar renders the working and planned entries and
  marks the active link; the user table shows counts and rows and updates a row
  after a successful role change.
- `npm run typecheck`, `npm test`, `npm run build` in `client/` are green. Full
  `npm run lint` still has two pre-existing errors in unrelated files; see
  `testing.md`.

## 7. Planned files (one operation at a time)

- `client/app/dashboard/layout.tsx`, `client/app/dashboard/page.tsx`
- `client/components/dashboard/sidebar.tsx`
- `client/app/dashboard/roles/page.tsx`, table component colocated with it
- `client/components/ui/` shadcn components used by the page (added from the
  existing local `shadcn` setup)
- `server/src/modules/admin/`, `server/src/modules/auth/session.ts`, the
  `routes/index.ts` mount and `app.ts` error handler (implemented)
- Colocated `*.test.tsx` files
- This document, `docs/README.md`, `docs/ui-ux-plan.md`, `docs/PRD.md`,
  `docs/implementation-backlog.md`
