# ADR-003 — JWT cookie, revocation, CSRF and password hashing

**Status:** Superseded by ADR-009 (2026-12-04). Kept for decision history; not the active auth design.
**Date:** 2026-11-30
**Traces:** PRD FR-01/02/03/20, BR-14/BR-20, D-04, NFR-02, UD-01, UD-11, `AGENTS.md` §5

## Context
JWT must be delivered in an httpOnly cookie and logout must invalidate the
token server-side (clearing the client cookie alone is insufficient). A booking
in progress must survive token expiry with a clear redirect (FR-20). CSRF
exposure comes with cookie auth. Password hashing and rate limiting are
required by `AGENTS.md` §5.

## Decision (recommendation)
1. **Transport:** JWT in a cookie with `HttpOnly`, `Secure` (production),
   `SameSite=Lax`, explicit path and bounded lifetime (proposed 1 hour). No
   refresh token in v1 — expiry is handled by FR-20's redirect flow.
2. **Revocation:** add `tokenVersion` to the user document and include it as a
   JWT claim. Logout increments the version; the auth middleware rejects tokens
   whose version does not match. This invalidates all of that user's tokens.
3. **CSRF:** `SameSite=Lax` plus an Origin/Referer check on state-changing
   requests (`POST`, `PATCH`). No CSRF-token scheme in v1.
4. **Password hashing:** Node's built-in `crypto.scrypt` with documented
   parameters and per-user salt — satisfies "dedicated password hashing
   algorithm" without a dependency. Bcrypt is the fallback if you prefer a
   dedicated library.
5. **Abuse controls:** rate limiting on register/login/booking and basic
   security headers. Proposed dependencies: `helmet` and `express-rate-limit`,
   each justified by a concrete security requirement — both need approval under
   `AGENTS.md` §7 before installation.

## Options considered
| Option | Benefit | Cost / reason not chosen |
| --- | --- | --- |
| Bearer token in `localStorage` | Simple fetch usage | XSS exposure; conflicts with D-04. |
| Denylist of JWT `jti` with TTL | Precise per-token revocation | Extra collection, cleanup job, more code; unnecessary at demo scale. |
| `tokenVersion` (chosen) | One field, no cleanup, easy test | Coarse: logs out all sessions for that user. |
| Double-submit CSRF token | Stronger cross-site protection | Extra client/server state; `SameSite=Lax` + Origin check is enough for v1. |
| Bcrypt/argon2 library | Familiar, battle-tested | Adds a dependency; `scrypt` is in the standard library. |

## Consequences
- Auth middleware validates signature, expiry, `tokenVersion`, and CSRF on every
  protected request; ownership checks remain separate (BR-07).
- AC-03 is satisfied server-side, not by clearing browser state.
- A `401` triggers the client's login redirect with preserved form data (AC-24).
- Coarse revocation may be revisited if multiple concurrent sessions become a
  requirement.

## Implementation configuration (approved 2026-12-01, security review)

These are configuration values for the approved design, not a new architectural
decision. They remain to be implemented and tested.

- CSRF: Origin header is **required** on `POST`/`PATCH`; missing or
  non-allowlisted Origin → `403 CSRF_REJECTED` (SEC-03).
- Rate limits via in-memory `express-rate-limit` (no Redis): register and login
  5 attempts / 15 min / IP; booking creation 10 requests / hour / user+IP;
  global fallback 100 requests / 15 min / IP; exceeded → `429 RATE_LIMITED`
  (SEC-05/07).
- JSON body limit 16 KB; keep `helmet` defaults for v1; custom CSP deferred
  unless the app is publicly deployed (SEC-02).
- No idempotency key in v1; duplicate-different-seat bookings are an accepted
  risk (SEC-04).

## Approval
Accepted by the owner on 2026-11-30, including the proposed dependencies
(`helmet`, `express-rate-limit`) and built-in `crypto.scrypt`. Implementation
configuration above was approved on 2026-12-01.
