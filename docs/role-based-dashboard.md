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
