# ADR-001 — Next.js UI with a separate Express REST API

**Status:** Accepted (project kickoff, recorded for traceability)
**Date:** 2026-11-30
**Traces:** `AGENTS.md` §3.2, PRD C-05, D-01/BR-13

## Context
Next.js can serve pages and host server-side logic (Route Handlers, Server
Actions). The agreed frontend stack is Next.js + Tailwind; the agreed backend
stack is Node + Express + TypeScript with MongoDB. We need one explicit
boundary between public read data and private booking operations.

## Decision
Keep the UI in `client/` (Next.js App Router) and the API in `server/`
(standalone Express). The browser calls the Express API over REST/JSON with a
JWT httpOnly cookie. Business rules and database access never live in Next.js.

## Options considered
1. **Separate Express REST API (chosen).** Independently testable with
   Supertest, framework-agnostic business logic, explicit HTTP contract. Cost:
   two processes/builds, CORS and API URL configuration, no automatic type
   sharing.
2. **Next.js Route Handlers only.** One deployable, no CORS, shared types.
   Rejected: couples domain logic to Next.js lifecycle and makes the agreed
   Express stack redundant.
3. **BFF/proxy layer in Next.js in front of Express.** Rejected: extra layer and
   a second way to fetch the same data for no v1 benefit.

## Consequences
- `docs/api-contract.md` is the single hand-maintained contract; both sides
  validate at the boundary.
- Two dev commands; client and server run as separate processes locally.
- No API logic may be silently moved into Next.js; changing this boundary needs
  a new ADR and owner approval.

## Confirmation
This decision was approved at kickoff and is recorded in `AGENTS.md` §3.2 and
the decision log row 1. No further approval is requested for ADR-001 itself.
