# Role-based dashboard access — spec and plan

> **Status: Implemented — owner decisions 2026-12-05.** Governs the dashboard only. Prior docs describe operator screens
> as future concepts with undefined permissions; this spec defines one narrow
> exception. Governing sources: `../AGENTS.md`, ADR-009, ADR-010, ADR-011,
> ADR-012 (accepted and implemented).

## 1. Decisions from the owner

1. An **operator** gets a placeholder page with its own sidebar link. No real
   operator actions are built now.
2. Role-only routes are **server-checked**: the role comes from the Better Auth
   session on the API, never from browser state. Hiding a link is not enough.

## 2. Routes and who may see them

| Route | Passenger | Operator | Admin | Content |
| --- | --- | --- | --- | --- |
| `/dashboard` | Yes | Yes | Yes | Overview and role-appropriate links. |
| `/dashboard/roles` | No | No | Yes | User counts + role table (ADR-010/011). |
| `/dashboard/operator` | No | Yes | No | Placeholder: "Operator tools coming soon". |
| `/dashboard/trains` | No | Yes | No | UI-only train form (`operator-train-form.md`), implemented. |

Admin does **not** get the operator link; the roles are treated as distinct.
Planned entries in the sidebar (Trains, Routes, etc.) remain non-links for
everyone. The `/dashboard` overview itself is role-aware: it shows a role-specific
heading and card, so a passenger never sees an admin link in the page content.

## 3. Server-checked guard

A helper in the client, `lib/server-auth.ts`, runs only in Server Components:

1. Read the incoming request's cookies with `next/headers` `cookies()`.
2. Call `GET /api/auth/get-session` on the Express API with that cookie and
   `cache: "no-store"`.
3. Validate the response: `user.role` must be one of `passenger`, `operator`,
   `admin`; anything else is treated as unauthenticated.
4. If there is no session → `redirect("/login")`.
   If the role is not allowed for that route → `redirect("/unauthorized")`.
5. A new `/unauthorized` page explains the user lacks permission.

The dashboard layout requires any authenticated role and passes the verified
role to the sidebar as a prop. Each role-specific page additionally requires its
own role. The helper is deliberately not memoized: a layout and a page may each
make one small session lookup per request.

**Why this still respects ADR-001:** the Express API owns authentication and the
session lookup. The Next.js layer only asks that API who the caller is and
redirects; it does not implement login logic or proxy domain endpoints.

## 4. Sidebar behavior

`components/dashboard/sidebar.tsx` becomes a Client Component that receives
`role` as a prop from the layout. It renders:

- Overview for everyone;
- User management only for `admin`;
- Operator console only for `operator`;
- the same disabled "Planned" entries for everyone.

It no longer calls `useSession()` for role — browser state is not authoritative.

## 5. Post-authentication routing

After a successful login or signup, the client reads the role from the Better
Auth **session response** and navigates by role:

| Session role | Destination |
| --- | --- |
| `admin` | `/dashboard/roles` |
| `operator` | `/dashboard/operator` |
| `passenger` | saved seat draft if one exists, otherwise `/dashboard` |
| no valid role | `/login` |

New accounts are always `passenger`, so signup goes to `/dashboard`. A saved seat
draft is used only for passengers; staff roles go straight to their dashboards.
The role is never taken from the form or from browser storage.

## 6. Out of scope

- Real operator features (today's departures, booking lookup, assistance
  queue — the old P-F01 concept).
- Allowing a user to choose a role at signup; new accounts remain `passenger`
  (ADR-009).
- Changing the admin user table or its endpoints.
- Client-side-only guards, `localStorage` tokens, or Bearer tokens.

## 7. Verification before done

- Unit test for the server auth helper: parses the API session response,
  rejects an unknown role, and uses the cookie from the request.
- RTL tests for the sidebar with each of the three roles: correct links appear
  and forbidden links do not.
- RTL test for the operator placeholder page.
- Supertest for the API endpoints remains green; their own admin checks are
  unchanged.
- `typecheck`, `test`, `build` in both packages.

## 8. Implementation operations (one at a time)

1. Approve this spec and ADR-012; update the docs indexes.
2. Add the server auth helper and `/unauthorized` page; apply guards to the
   dashboard layout and role-specific pages.
3. Filter the sidebar by role and add the operator placeholder page.
4. Add the tests listed in §6.
5. Final doc sync and full verification.

All five steps are complete, including final verification.

## 9. Header dashboard link (implemented 2026-12-09)

Owner decision 2026-12-09: `client/components/site-header.tsx` now has one
**Dashboard** link for authenticated users, pointing to `/dashboard`. The same
`links` array feeds the desktop and mobile navigation, so both got it without
a second edit.

- This is a navigation convenience, **not** an access change. `/dashboard`
  stays guarded by `requireRole(ALL_ROLES)` and role-specific pages keep their
  own guards (§3). Hiding or showing a link never grants access.
- The link targets the role-aware overview (§2), not a role-specific
  destination. Each role already sees its own heading and card there.
- Guests keep only Search and Log in.
- Verification (2026-12-09): the RTL test checks the link for a signed-in
  user, its absence for a guest, and its presence in the mobile menu; in
  `client/`, `typecheck` is clean, the full `test` run passes (23 files, 89
  tests) and `build` succeeds.

## 10. Train tickets action (implemented 2026-12-09)

Owner request 2026-12-09: the operator-only trains page now has one new
**Tickets** action per sample train, linking to
`/dashboard/trains/{number}/tickets` (for example
`/dashboard/trains/T101/tickets`). A dynamic route segment carries the chosen
train without a query parameter.

- The destination is an operator-only Server Component at
  `client/app/dashboard/trains/[number]/tickets/page.tsx`. It awaits `params`,
  keeps a `requireRole(["operator"])` guard, and renders only a heading and a
  short "coming soon" placeholder. No data loading, API call, table or
  cancellation.
- The existing disabled View/Edit/Delete buttons on `/dashboard/trains` are
  unchanged. This adds one link; it does not implement train detail, update or
  delete.
- No API contract, data model, security rule or dependency change.
- Verification (2026-12-09): the RTL test checks the Tickets links and their
  hrefs; a small test checks that the placeholder page requires the operator
  role; in `client/`, `typecheck` is clean, the full `test` run passes (24
  files, 90 tests) and `build` succeeds.

## 11. Train tickets data display (implemented 2026-12-09)

The tickets page at `/dashboard/trains/[number]/tickets` displays that train's
bookings using the staff endpoint API-B05 (`train-bookings-api.md`). Its guard
is `requireRole(["operator", "admin"])` to match the API; the trains list
itself stays operator-only.

- The client uses a dedicated `loadTrainBookings` helper in
  `client/api/bookings.ts` with the session cookie forwarded from
  `next/headers`. The page renders a table (Reference, Journey date, Class,
  Seats, Status), an empty state when there are no bookings, and a readable
  error when loading fails.
- No aggregation or other collections are read. The route and the Tickets link
  added in §10 are unchanged.
- Verification (2026-12-09): RTL tests cover the staff guard, the table, the
  empty state and the error state; 94 client and 67 server tests pass, with
  `typecheck` and `build` clean in both packages.

## 12. Passenger chat page (implemented 2026-12-10)

Owner request 2026-12-10, client wiring 2026-12-11: `/dashboard/chat` is a
**passenger-only chat page** that sends text to the POST endpoint in
`chat-api.md` and displays the generated reply. Streaming stays deferred.

- The page is a Server Component with `requireRole(["passenger"])` (unauthenticated
  → `/login`, other roles → `/unauthorized`) and renders a small Client Component
  with the message list, text input and Send button.
- The Send handler appends the typed text, clears the input, shows a
  "Thinking…" loading bubble while `POST /api/v1/chats` is pending, then
  replaces it with the real reply; a failed request shows an error instead of
  a fake answer. Assistant replies are rendered as markdown (bold, bullets,
  paragraphs) with pinned `react-markdown` 10.1.0; user messages stay plain.
- The sidebar has a passenger-only Chat link (owner decision 2026-12-10);
  staff and guests do not see it. No new dependency, no schema change, and no
  change to the existing dashboard pages.
- Verification (2026-12-11): the RTL test covers the passenger guard, sending
  text, the loading indicator, the returned reply and the error state; the
  sidebar test covers the passenger-only Chat link; in `client/`, `typecheck`
  is clean, the full `test` run passes (26 files, 105 tests) and `build`
  succeeds, with `/dashboard/chat` as a dynamic route.
