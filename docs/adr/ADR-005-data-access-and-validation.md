# ADR-005 — Data access and request validation libraries (revised)

**Status:** Accepted — revised 2026-12-01 (replaces the 2026-11-30 Mongoose + Zod decision)
**Date:** 2026-11-30 · **Revised:** 2026-12-01
**Traces:** PRD NFR-08, UD-08, FR-13/FR-14, `AGENTS.md` §7 (dependency rules)

## Context
All database access goes through repositories, and every incoming Express API
request is validated at the boundary (FR-13, AC-13). TypeScript strict mode is
required in both packages. The original decision selected Mongoose + Zod. The
owner revised that decision on 2026-12-01 to use the MongoDB native Node.js
driver and `express-validator` instead.

## Decision (revised, approved 2026-12-01)
- **MongoDB native Node.js driver (`mongodb`)** is the only database access
  library. Repositories own collection handles, typed document interfaces and
  index creation. There is **no ODM** and no Mongoose dependency.
- **`express-validator`** validates incoming API requests in middleware chains
  (body, params, query). Validation failures are normalized into the approved
  error envelope: `{ error: { code: "VALIDATION_FAILED", message, details: [{ field, message }] } }`.
- TypeScript strict mode stays enabled. Document shapes are expressed as
  explicit TypeScript interfaces in the owning feature module's `types.ts`;
  there is no ODM schema layer.
- Database invariants (email uniqueness, booking reference uniqueness, seat
  reservation uniqueness) are enforced by **MongoDB indexes** and service
  rules, not by ODM schema validation.
- Validation logic lives in the server package only. The client performs light
  usability checks but treats server responses as authoritative.
- No second validation library, no ODM and no date library beyond ADR-006's
  Luxon.

## Options considered
| Option | Benefit | Cost / reason not chosen |
| --- | --- | --- |
| Native driver + `express-validator` (chosen) | Express-native validation; direct driver control; no ODM abstraction | More explicit typing/mapping code; service and index rules must carry invariants that an ODM would help express |
| Mongoose + Zod (original 2026-11-30 decision) | ODM schemas and typed Zod parsing | **Rejected by owner revision 2026-12-01** |
| Native driver + hand-written guards | Fewest dependencies | Error-prone and inconsistent; rejected |
| Other ODMs / decorator validators | Familiar to some | Unnecessary tooling; rejected |

## Consequences
- Approved runtime dependencies are now `mongodb` and `express-validator`;
  `mongoose` and `zod` are removed from the server manifest. Exact versions are
  pinned at T-02 and nothing is installed yet.
- Repositories are the only place calling the MongoDB driver; services never
  touch the driver directly (ADR-002).
- `docs/data-model.md` must document collections, indexes and TypeScript
  document types — not Mongoose schemas.
- `express-validator` error details must be mapped to the API `details[].field`
  format; no raw validator errors are returned.
- Query construction must use typed driver filters; never spread user objects
  into filters (SEC-08/T-08).

## Approval
Original decision accepted 2026-11-30. Revised decision approved by the owner on
2026-12-01. On 2026-12-02 the owner confirmed: the in-place ADR revision is
retained (no new ADR-009); provisional exact versions `mongodb@6.10.0` and
`express-validator@7.2.0` are recorded for verification/pinning at T-02; and
validator failures are normalized to the existing `422 VALIDATION_FAILED`
envelope with `details[].field/message`. Nothing has been installed or
implemented.
