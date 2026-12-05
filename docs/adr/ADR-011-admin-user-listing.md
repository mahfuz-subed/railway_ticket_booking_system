# ADR-011 — Admin user listing for the role table

**Status:** Accepted — owner approval 2026-12-05; endpoint implemented 2026-12-05, UI pending.
**Date:** 2026-12-05
**Traces:** ADR-009, ADR-010, `admin-dashboard.md`, `admin-users-table.md`

## Context

The current role page requires typing an email. The owner wants the
mentor-inspired view instead: show how many users exist and let an admin change
a role from a per-row selector. That requires a list of accounts.

The mentor's project first used Better Auth's admin plugin (`listUsers`) and
later moved to its own backend endpoint with a Bearer token taken from a Next.js
server action. Its signup form also sends the role, which required changing the
role field to `input: true` and adding a client type plugin.

## Options

| Option | Benefit | Cost / reason |
| --- | --- | --- |
| A — Better Auth admin plugin `listUsers` | Ready-made endpoint. | New plugin/dependency; the role issue at signup in the mentor's project came from making `input: true`. Rejected. |
| B — Own `GET /api/v1/admin/users` endpoint (proposed) | Fits ADR-001/009: single REST contract, session cookie, no new dependency. | We must write and test the endpoint and keep the field allow-list current. |
| C — Next.js server action proxying Better Auth with a Bearer token | Matches the mentor's final code. | Violates ADR-001 (no Next.js API logic) and ADR-009 (no Bearer token / token in JS). Rejected. |

## Proposed decision

1. Add `GET /api/v1/admin/users` to the existing `admin` module, using the
   four-file pattern (`model`, `service`, `controller`, `routes`).
2. Authorize from the Better Auth session: no session → `401 AUTH_REQUIRED`;
   actor role other than `admin` → `403 ROLE_FORBIDDEN`. No client-supplied
   role is trusted.
3. Return only `email`, `name`, `role` and `createdAt`; never `_id`. No
   pagination in v1. Unknown stored roles display as `passenger`.
4. The client fetches this list through `client/api/admin.ts` with
   `credentials: "include"`, renders stats and a table, and calls the existing
   `PATCH /api/v1/admin/users/role` when a row's selector changes.
5. Signup stays `passenger` only (`input: false`); no admin plugin and no
   `inferAdditionalFields` change.
6. The dashboard UI guard is not added by this ADR, per the owner's earlier
   instruction; server-side authorization still applies to both endpoints.

## Consequences

- One more documented endpoint in `api-specification.md` and `openapi.yaml`.
- User email and name become readable by admins — acceptable for an admin-only
  local demo, but it must stay behind the server-side role check.
- The single-email form is replaced; its tests are replaced by table tests.

## Verification

Supertest for `200`/`401`/`403` and no `_id` in the body; RTL for stats counts
and per-row role changes. Full checks in both packages before completion.

## Approval

Owner approval is required before implementation. The Incremental Development
Rules in `AGENTS.md` still apply one operation at a time.
