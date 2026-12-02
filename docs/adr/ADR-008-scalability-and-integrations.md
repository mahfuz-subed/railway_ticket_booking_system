# ADR-008 — Scale posture and external integrations

**Status:** Accepted (2026-11-30)
**Date:** 2026-11-30
**Traces:** PRD C-04, C-05, D-07, BR-11, NFR-03, project-scope §3 (Phases 3/4/5)

## Context
This is a local portfolio demo with a few dozen seeded trains, low concurrency
and no committed performance numbers (C-04, D-07). Payments are Phase 3 and
railway management is Phase 4; notifications are Phase 5. Adding infrastructure
or integration abstractions now would be speculative.

## Decision (recommendation)
1. **Runtime:** one Express process and one MongoDB instance for local demo.
   Vertical scaling only; no clustering, load balancer, or container orchestration.
2. **No infrastructure upfront:** no cache, message queue, search index service,
   background jobs, or microservices. Correctness comes from DB indexes and the
   transaction in ADR-004.
3. **No external integrations in v1:** no payment gateway, email/SMS, maps,
   third-party login, analytics or currency conversion. Fares are seeded numbers
   formatted in BDT (FR-19/BR-17).
4. **Future-proofing limited to good boundaries:** the API is stateless except
   revocation state in MongoDB, so more instances could run later without a
   redesign. Integration adapters for payments/notifications are deferred to
   their own ADRs and PRD amendments.
5. No numeric performance commitments; NFR-03 remains qualitative.

## Options considered
| Option | Benefit | Cost / reason not chosen |
| --- | --- | --- |
| Microservices + queue + cache | Scalability for high load | Massive complexity for a local demo; violates AGENTS §7. |
| Payment/notification adapters now | Easier later integration | No approved requirements; hypothetical providers; YAGNI. |
| Single process, no integrations (chosen) | Fast, focused, testable | Would need deliberate work if scope grows; acceptable for v1. |

## Consequences
- If Phase 3/4/5 is approved, new ADRs will cover provider choice, data model
  changes and any new infrastructure.
- `docs/architecture.md` must be updated in the same change if this posture
  changes.

## Approval
Accepted by the owner on 2026-11-30.
