# Architecture Decision Records (ADRs)

Each ADR records one consequential technical decision with its context,
options, trade-offs and consequences. ADRs are written **before** implementation
(`AGENTS.md` §4) and are updated in the same change if the decision changes.

**Status legend:** `Accepted` = approved by the owner; `Proposed` = awaiting
approval; `Superseded` = replaced by a later ADR. As of 2026-11-30 all ADRs
below are **Accepted**.

| ADR | Title | Status | Blocks |
| --- | --- | --- | --- |
| [ADR-001](ADR-001-api-boundary.md) | Next.js UI with separate Express REST API | Accepted (kickoff) | Setup |
| [ADR-002](ADR-002-structure-and-module-boundaries.md) | Two-package structure and module boundaries | Accepted | All implementation |
| [ADR-003](ADR-003-authentication-and-session-control.md) | JWT cookie, revocation, CSRF and password hashing | **Superseded by ADR-009** | FR-01, FR-02, FR-03, FR-20 |
| [ADR-004](ADR-004-seat-booking-concurrency.md) | Double-booking prevention and multi-seat atomicity | Accepted | FR-08, FR-09, FR-12, AC-08 |
| [ADR-005](ADR-005-data-access-and-validation.md) | Data access and request validation libraries (revised 2026-12-01: native driver + `express-validator`) | Accepted (revised) | FR-14 and all data access |
| [ADR-006](ADR-006-date-and-time-representation.md) | Asia/Dhaka date wire format and time handling | Accepted | FR-04, FR-05, FR-06, FR-07, AC-18 |
| [ADR-007](ADR-007-booking-reference-format.md) | Human-readable booking reference | Accepted | FR-15, AC-17 |
| [ADR-008](ADR-008-scalability-and-integrations.md) | Scale posture and external integrations | Accepted | Deployment/integration work |
| [ADR-009](ADR-009-authentication-and-roles.md) | Better Auth authentication and three roles (`passenger` / `operator` / `admin`) | Accepted (2026-12-04); supersedes ADR-003 | FR-01, FR-02, FR-03, FR-20, C-01 |
| [ADR-010](ADR-010-admin-role-assignment.md) | Privileged role assignment endpoint | Accepted (2026-12-04), implemented | API-ADM01, `admin-dashboard.md` |
| [ADR-011](ADR-011-admin-user-listing.md) | Admin user listing for the role table | Accepted (2026-12-05), endpoint implemented, UI pending | `admin-users-table.md` |
| [ADR-012](ADR-012-role-based-route-guards.md) | Server-checked role guards for dashboard routes | Accepted (2026-12-05), guards implemented | `role-based-dashboard.md` |
| [ADR-013](ADR-013-train-creation-ownership.md) | Operator-created trains and creator ownership | **Proposed (2026-12-05)** — owner approval needed before code | `train-creation-api.md` |

Product assumptions AMB-09 (A-01/A-02/A-04/A-05/A-08) are **not** decided by these ADRs; they were confirmed separately by the owner on 2026-11-30 (origin-stop departure is the cancellation cutoff).
