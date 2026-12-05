# ADR-010 — Privileged user role assignment

**Status:** Accepted — owner approval 2026-12-04; implemented 2026-12-04.
**Date:** 2026-12-04
**Traces:** ADR-009, `admin-dashboard.md`, `AGENTS.md` §3.6/§4/§5

## Context

ADR-009 introduced `passenger`, `operator` and `admin` and said role changes are
a privileged server-side action, leaving the workflow for later. The UI-only
page at `/dashboard/roles` now exists, but it only previews a change; there is
there was no endpoint to change a role. Better Auth owns `/api/auth/*` and the `user`
collection, and its `role` field is configured with `input: false`
(`server/src/config/auth.ts`), so a client payload cannot set a role through
sign-up or sign-in. Domain data uses the native MongoDB driver (ADR-005).

The API spec says internal MongoDB ObjectIds are **never** serialized
(`api-specification.md` §2, AS-01/AS-04). A URL containing a user ObjectId would
break that rule, so the account must be identified by a public field.

## Options

| Option | Benefit | Cost / reason |
| --- | --- | --- |
| A — `PATCH /api/v1/admin/users/{userId}/role` with `{ "role": "..." }` | REST sub-resource; stable id. | Exposes a MongoDB ObjectId, which the contract forbids; would need a new public id field. Rejected. |
| B — `PATCH /api/v1/admin/users/role` with `{ "email", "role" }` (chosen) | Uses the email already on the UI form; no ObjectId exposed; role allow-listed server-side. | Email is an identifier in a body filter; an unknown email returns `404` to an admin only. |
| C — Better Auth admin plugin | Library-managed role operations. | New plugin/dependency and behaviour not approved; less explicit control for our contract. Rejected. |

## Proposed decision

1. Add one domain endpoint: `PATCH /api/v1/admin/users/role`, body
   `{ "email": "...", "role": "passenger" | "operator" | "admin" }`, under a
   new `admin` module (`model`, `service`, `controller`, `routes`) following
   the existing `payments`/`train` pattern. The model holds the collection and
   the types; the service uses the collection directly.
   It is mounted at `/admin/users` under the existing `/api/v1` router, so the
   full path is `/api/v1/admin/users/role`.
2. Authentication and authorization are separate: middleware reads the session
   via `auth.api.getSession({ headers: req.headers })`; no session → `401
   AUTH_REQUIRED`. The **service** compares the actor's session-derived role to
   `admin`; anything else → `403 ROLE_FORBIDDEN`. A client-supplied role is
   never used as the actor's role.
3. Validation at the boundary (express-validator): `email` must be a valid
   email string; `role` must be one of the three allowed strings. Unknown body
   fields are ignored, not spread into the database update.
4. The service resolves the target by normalized email through the model's
   collection and updates **only** `user.role` with an explicit `$set` using
   the native driver. No other user field is writeable through this endpoint,
   and no ObjectId is serialized in the response.
5. An actor may not change their own role (`409 SELF_ROLE_CHANGE_FORBIDDEN`),
   preventing accidental lockout. Removing the *last* admin remains possible
   and is recorded as an accepted risk for this local demo.
6. The request is idempotent: setting the current role again returns `200` with
   the unchanged role. Unknown email → `404 NOT_FOUND`.
7. Origin check, 16 KB body limit and a dedicated in-memory limit of 10
   requests/hour/IP apply (same tools as the existing security rules; no new
   dependency).
8. Role is read from the user record on each session check, so a changed role
   takes effect on the next request. This must be verified during implementation.
9. No inventory-management or user-listing endpoint is added by this ADR.

## Trade-offs and consequences

- Option B keeps the write narrow, testable and free of exposed internals; the
  cost is using an email as the lookup key instead of an immutable id.
- Adding a domain route to a Better Auth-owned collection requires care: the
  adapter may change field names, so the service must use verified names.
- This module follows the four-file `model`/`service`/`controller`/`routes`
  pattern already used by `payments` and `train`. `AGENTS.md` §3.3 and ADR-002
  describe a separate `repository` and `types` split; that mismatch is a
  documentation task, not a reason to give this module a different shape.
- This expands the documented v1 surface; `api-specification.md` and
  `openapi.yaml` are amended in the same change along with this ADR.
- `docs/api-specification.md` currently lists domain URLs as `/api/...` while
  `server/src/app.ts` mounts them at `/api/v1/...`. This ADR follows the
  implemented mount; the older inventory is flagged for the final doc-sync task
  rather than silently rewritten here.

## Verification (performed)

- Service unit tests: non-admin rejected, each allowed role accepted,
  disallowed role rejected, self-change rejected.
- Supertest against the exported app: `401`, `403`, `403 CSRF_REJECTED`, `404`,
  `422`, `429`, and the happy path with `200` — with Better Auth session lookup
  stubbed and an isolated test database.

## Approval

Owner approval was given on 2026-12-04 and the endpoint was implemented in the
same change. The Incremental Development Rules in `AGENTS.md` still apply one
operation at a time; the client table is wired to the endpoint, while protecting
the dashboard remains a separate operation.
