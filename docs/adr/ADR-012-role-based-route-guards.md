# ADR-012 — Server-checked role guards for dashboard routes

**Status:** Accepted — owner approval 2026-12-05; guards, role-filtered sidebar and operator placeholder implemented.
**Date:** 2026-12-05
**Traces:** ADR-001, ADR-009, `role-based-dashboard.md`

## Context

The dashboard shell exists and is open to everyone, as originally requested.
The owner now wants role-appropriate links and protected routes: admins reach
the user table, operators reach their own area, passengers do not reach either.
ADR-009 defines the three roles and says role is derived from the server session,
never from client input.

## Options

| Option | Benefit | Cost / reason |
| --- | --- | --- |
| A — Filter links and redirect in the browser using `useSession()` | Smallest change. | Not access control; a user can type the URL directly. Contradicts `AGENTS.md` §5. Rejected. |
| B — Next.js middleware reading the session | Runs before render. | Would need a second auth path in the Next app and duplicate Better Auth configuration; weakens the ADR-001 boundary. Rejected for now. |
| C — Server Component guard calling the Express session endpoint (chosen) | Keeps the API authoritative; no new dependency; role checked before page content renders. | One or two small HTTP calls per navigation; requires a redirect page. |

## Proposed decision

1. Add `client/lib/server-auth.ts`, used only from Server Components. It reads
   the request cookies via `next/headers`, calls `GET /api/auth/get-session` on
   the Express API with those cookies, and validates the returned `user.role`
   against the three ADR-009 values.
2. Missing/invalid session → `redirect("/login")`; wrong role →
   `redirect("/unauthorized")`. No role is accepted from a client prop or form.
3. `app/dashboard/layout.tsx` requires any authenticated role and passes the
   verified role to the sidebar. `/dashboard/roles` requires `admin`;
   `/dashboard/operator` requires `operator`.
4. The sidebar renders links from the server-provided role, not from
   `useSession()`.
5. Operator gets a placeholder page only; no operator actions are introduced.
6. No new package, no Bearer token, no localStorage, no Next.js route handler
   proxying domain endpoints.

## Consequences

- A direct visit to a forbidden URL redirects before any protected UI renders.
  The domain APIs keep their own independent admin checks (ADR-010/011).
- The guard depends on the API being reachable during server rendering; the
  local demo runs both processes on the same machine.
- Docs that call operator screens "future/undefined" need a narrow exception
  for this placeholder; real operator capabilities still require a PRD change.

## Verification

Helper unit test with a stubbed session response; RTL tests for role-filtered
sidebar links and the operator page; existing API tests remain green.

## Approval

Owner approval is required before implementation. Work proceeds one operation
at a time under `AGENTS.md`.
