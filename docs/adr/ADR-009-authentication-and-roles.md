# ADR-009 — Better Auth authentication and three roles

**Status:** Accepted — owner request 2026-12-04. Supersedes ADR-003.
**Date:** 2026-12-04
**Supersedes:** ADR-003 (JWT cookie, revocation, CSRF and password hashing)
**Traces:** PRD FR-01/02/03/20, C-01, BR-06/BR-07/BR-13, `AGENTS.md` §4/§5/§7

## Context

ADR-003 approved a self-built authentication system: a JWT in an httpOnly
cookie, `tokenVersion` revocation, `SameSite=Lax` plus an Origin check, and Node's
built-in `crypto.scrypt` for passwords. The owner now wants authentication to be
provided by **Better Auth** with MongoDB, and wants three roles:
`passenger`, `operator` and `admin`.

This changes an approved architecture decision and the v1 scope recorded in PRD
C-01 ("no admin or staff role in v1"). Under `AGENTS.md` §4, the decision must be
recorded in an ADR before code is written. Documentation updates to the PRD,
data model and API contract are required in later operations.

## Decision

1. **Better Auth** is the authentication system. It owns the `/api/auth/*`
   surface (signup, signin, signout, session) and its MongoDB adapter owns the
   auth collections.
2. The three roles are `passenger`, `operator` and `admin`.
   - Every new account is created as `passenger`.
   - Role changes are a privileged server-side action. The future admin page may
     promote a passenger to `operator` or `admin`; this feature does not grant
     elevated roles at signup.
3. Role is stored on the user record and **derived from the server session** on
   every request. A client-supplied role, owner id, status or fare is never
   trusted (`AGENTS.md` §5).
4. The existing native MongoDB driver remains the only database access layer for
   domain data (ADR-005 is unchanged). Better Auth's adapter manages only the
   auth collections it needs.
5. ADR-003's custom JWT, `tokenVersion`, hand-rolled cookie handling and
   `crypto.scrypt` code path are retired for authentication. Session settings,
   CSRF behaviour and rate limiting must be configured explicitly in Better Auth
   and documented before implementation.
6. Exact package versions will be verified and pinned in the dependency step;
   nothing is installed as part of this ADR.

## Options considered

| Option | Benefit | Cost / reason |
| --- | --- | --- |
| Better Auth with MongoDB adapter (chosen) | Owner-requested; provides signup/signin/session handling and a role field. | New dependency; requires careful cookie/session configuration and docs updates. |
| Keep ADR-003 self-built JWT + scrypt | No new dependency; already documented. | Rejected by owner request; no built-in role model. |
| Auth.js / NextAuth | Familiar in Next.js ecosystem. | Different deployment shape and not requested; rejected. |
| Home-grown sessions | Full control. | Forbidden by `AGENTS.md` §5 ("no ad-hoc session hacks"). |

## Consequences

- ADR-003 is **superseded**, not merely amended. Its JWT/`scrypt`/`tokenVersion`
  checks are not implemented in this new path.
- PRD C-01 and the role table must be updated: operator/admin roles are added to
  the model, but the admin promotion UI remains a separate future operation.
- The API contract must be rewritten around Better Auth's `/api/auth/*` routes;
  the old `POST /api/auth/register|login|logout` contracts no longer apply.
- Security review must re-check cookie flags, CSRF protection, rate limits and
  ownership enforcement under the new auth system.
- The client needs a Better Auth React client, and both packages need exact
  pinned versions plus `BETTER_AUTH_SECRET` / URL configuration in `.env.example`.
- Tests must prove that role comes from the session and that a passenger cannot
  reach operator/admin actions.

## Approval

Owner requested Better Auth with MongoDB and three roles on 2026-12-04. This ADR
records that decision. Implementation remains gated behind the documentation
updates listed above and the Incremental Development Rules in `AGENTS.md`.
