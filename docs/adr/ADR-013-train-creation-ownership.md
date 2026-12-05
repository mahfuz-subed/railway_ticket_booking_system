# ADR-013 — Operator-created trains and creator ownership (Proposed)

**Status:** Proposed — owner decisions 2026-12-05; approval required before code.
**Date:** 2026-12-05
**Traces:** ADR-004, ADR-009, ADR-012, `database-design.md` §4.3,
`operator-train-form.md`

## Context

The v1 plan made train inventory read-only and seed-driven. The operator train
form now collects a train locally, and the owner wants the next step to save it
while recording **who created it**. Later, operators will be allowed to edit,
delete and read only the trains they created, with admin override.

Fares are entered as BDT taka in the form but stored as integer paisa in MongoDB.

## Options

| Option | Benefit | Cost / reason |
| --- | --- | --- |
| A — Store `createdBy` (session user id) on each train (proposed) | Simple, explicit ownership; supports future owner filters with an index. | Adds one field and a migration note; must never come from the request body. |
| B — No creator field; infer ownership from train number | No schema change. | Unreliable and impossible to audit. Rejected. |
| C — Embed a copy of the creator user document | Rich display data. | Duplicates stale name/email/role data. Rejected. |
| D — Client sends paisa | Less server math. | Conversion rule would live in the browser and could drift. Rejected by owner. |

## Proposed decision

1. Add `POST /api/v1/trains`. Request body: `number`, optional `name`,
   `acFareBdt` and `nonAcFareBdt` as decimal taka strings/numbers, and `stops`
   (`stationCode`, optional `arrivalTime`, optional `departureTime`). The server
   converts taka to integer paisa and sets `classes`, `timezone`, `utcOffset`,
   `order`, `createdAt`, `updatedAt` and `createdBy` itself.
2. Auth: session required; actor role must be `operator` or `admin`. The actor's
   id and role come from `auth.api.getSession`; no client-supplied identity,
   role, fare unit or timestamp is trusted.
3. Store `createdBy` as the string user id from the session. Add an index on
   `{ createdBy: 1 }` and enforce the already-documented unique index on
   `{ number: 1 }` in code at startup.
4. Validation at the boundary with `express-validator`: number pattern
   `^[A-Z][0-9]{2,5}$`, at least two stops, unique station codes, ordered stops,
   `HH:mm` local times, non-negative fares. Unknown fields are ignored.
5. Duplicate train number → `409 TRAIN_NUMBER_TAKEN`. Success → `201` with a
   `Location` header and the documented `{ data, meta }` envelope.
6. Origin check and rate limiting apply to this state-changing route, using the
   existing middleware libraries (no new dependency).
7. Future edit/delete/read-own authorization: an operator may act only where
   `createdBy === actorId`; an admin may act on any train. This is recorded now
   but not implemented by this ADR.
8. No transaction is needed for a single document insert. Public train search
   and detail remain unchanged.

## Consequences

- `database-design.md` must record the new `createdBy` field and index before
  the code changes.
- The session helper must expose the user id alongside email and role.
- The centralized error handler must understand train domain errors without
  leaking stack traces.
- Tests must stub the session and the collection; no network or real database.

## Verification

Service unit tests: taka→paisa conversion, server-derived fields, duplicate
handling. Supertest: `201` + `Location`, `401`, `403`, `409`, `422`, Origin
rejection. Full client/server checks after the UI is wired.

## Approval

Owner approval is required before implementation. Work proceeds one operation
at a time under `AGENTS.md`.
