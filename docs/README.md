# Documentation Index

This directory is the single source of truth for project documentation.
`AGENTS.md` at the repository root defines the rules for how this directory is
used. Documentation is written **before** the code it describes and updated in
the **same change** as that code.

## Current status

Implementation in progress (synced 2026-12-05). Both packages are scaffolded;
auth, the app shell, login/register, the admin dashboard shell, the
role-assignment page and its API endpoint exist. Most v1 features remain open.
The documents marked *planned* below are still created as work begins — do not
generate them all at once or fill them with placeholders.

## Documents

| Document | Status | Purpose |
| --- | --- | --- |
| `../AGENTS.md` | Created | Governing rules: purpose, stack, architecture, documentation, security, testing, anti-overengineering. |
| `README.md` | Created | This index. |
| `PRD.md` | Final (v1.1) | Approved product requirements: goals, roles, FR-01…FR-20 / NFR / BR-01…BR-20 / AC-01…AC-24 IDs, assumptions, resolved and open decisions. |
| `project-scope.md` | Draft for review | MVP, later phases, out-of-scope features, priorities, dependencies, ambiguity register. |
| `user-flows.md` | Draft for review | User stories by role, main journeys and alternative flows, failure scenarios, requested-topic coverage. |
| `architecture.md` | Final (v1.0) | System shape, frontend/backend responsibilities, module boundaries, REST conventions, auth, integrations, trade-offs. |
| `database-design.md` | Final (v1.0) | MongoDB collections, fields/types, validation, indexes, ER diagram, embedding decisions, availability/concurrency design, resolved design decisions. |
| `api-specification.md` | Final (v1.1), auth section revised 2026-12-04 | Endpoint-by-endpoint REST contract; amended for Origin requirement, 16 KB body limit, rate limits and `429 RATE_LIMITED`. Auth section now describes Better Auth (ADR-009). Cross-checked with OpenAPI. |
| `openapi.yaml` | Final (v1.1), auth paths revised 2026-12-04 | Machine-readable OpenAPI 3.0.3 contract for v1 endpoints only, including `429 RATE_LIMITED` and the Better Auth paths. |
| `ui-ux-plan.md` | Final (v1.0) | Sitemap, page inventory, navigation, dashboards, ASCII + Mermaid wireframes, component inventory, design system, responsive/a11y and state rules. |
| `admin-dashboard.md` | Accepted scope amendment (2026-12-04) | Written spec for the UI-only `/dashboard` layout and `/dashboard/roles` page; the two-page exception to the plan's future-only admin screens. |
| `admin-users-table.md` | Accepted plan (2026-12-05) | Owner-requested replacement of the role form with user counts and a per-row role table; implementation follows one operation at a time. |
| `admin-dashboard-summary.md` | Implemented (2026-12-10) | Admin-only booking status counts; `/dashboard` fetches and displays them for admins. |
| `chat-api.md` | Implemented (2026-12-11; booking access 2026-12-12) | Passenger-only chat: FAQ-grounded policy answers and latest-own-booking lookup; replies saved and rendered as markdown. |
| `role-based-dashboard.md` | Implemented (2026-12-05; chat page 2026-12-10) | Role-filtered sidebar with passenger Chat link, guards, header Dashboard link, Tickets action, and chat UI shell. |
| `operator-train-form.md` | Implemented (2026-12-05) | Operator-only, UI-only train creation form with a timetable-style stops editor; no database call yet. |
| `train-creation-api.md` | Proposed (2026-12-05) | Save-a-train endpoint with server-derived creator id and taka→paisa conversion; ADR-013. |
| `booking-unpaid-api.md` | Accepted amendment (2026-12-06) | Backend-only booking save endpoint with `status: "unpaid"`; first slice of API-B01. |
| `booking-client-wiring.md` | Accepted plan (2026-12-06) | Booking form calls the save API; temporary auto-numbered seats, passenger details not saved yet. |
| `booking-detail-api.md` | Accepted (2026-12-06) | Owner-only GET booking detail by reference; 404 masking; prerequisite for the payment review page. |
| `booking-list-api.md` | Accepted plan (2026-12-08) | Passenger-only GET `/api/v1/bookings` filtered by session ownerId, newest first; needed by the `/bookings` page. |
| `train-bookings-api.md` | Implemented (2026-12-09) | Operator/admin GET `/api/v1/bookings/train/{trainNumber}` from the bookings collection only; no aggregation yet. |
| `staff-bookings-page.md` | Implemented (2026-12-12) | Operator/admin `/dashboard/bookings` page and API-B06 `GET /api/v1/bookings/all`; all bookings, newest first, no pagination. |
| `payment-page-plan.md` | Accepted scope amendment (2026-12-06); agg endpoint fixed 2026-12-09 | UI-only payment review page and Pay Now placeholder; staff-only `/payments/agg` now returns paid bookings with a seat count. |
| `my-bookings-page.md` | Implemented (2026-12-08) | Passenger-only `/bookings` page; fetches and displays the user's bookings in a table; detail/cancel deferred. |
| `security-and-risk-analysis.md` | Draft — all SEC decisions accepted, pending finalization | Threat model, permission matrix, risk register, mitigations, critical release controls and security test checklist. |
| `security-todo.md` | Open (2026-12-12) | Ranked, tracked follow-ups from the server API security review; one item at a time with a progress log. |
| `client-security-todo.md` | Open (2026-12-12) | Ranked client/UI and form security follow-ups with a progress log; no code changed by the review. |
| `development-roadmap.md` | Final (v1.0) | Implementation-ready v1 roadmap: epics, task map, order, sprints, milestones, verification and open items. |
| `requirements-traceability.md` | Final (v1.0) | FR/user story/AC → epic/task/test cross-reference; no requirement changes. |
| `implementation-backlog.md` | Final (v1.0) | Task-by-task backlog with IDs, dependencies, effort, outcomes, completion criteria and testing. |
| `ai-handoff.md` | Created | Orientation for incoming agents: current stage, decision references, open items, next task and constraints. Not a decision record. |
| `design/design-prompts.md` | Created | Generic step-by-step design workbook (design rationale, critique, hand-off). Not a decision record. |
| `design/DESIGN.md` | Created | Stitch-importable design system derived from the approved UI plan §8 and Tailwind config; not a new decision. |
| `design/stitch-prompts.md` | Created | Paste-ready Google Stitch prompts for generating v1 screens and the prototype flow; not a decision record. |
| `design/image-sources.md` | Created | Licensed remote image used by the client and its allow-listed host; not a decision record. |
| `adr/` | Created | Architecture Decision Records; ADR-003 records approved rate-limit/Origin configuration. |
| `getting-started.md` | Partial | Manual MongoDB backup/restore and replica-set prerequisite only; install/run/test sections TBD. |
| `api-contract.md` | Superseded | Replaced by `api-specification.md` + `openapi.yaml`; do not create a third contract. |
| `data-model.md` | Planned | MongoDB collections, indexes, and invariants (especially seat uniqueness). Updated with every schema change. |
| `testing.md` | Created 2026-12-05 | Current test tools, commands and coverage; booking/concurrency tests still pending. |

## Decision records

See `adr/README.md`. ADR-001 (API boundary) was accepted at kickoff; ADR-002
through ADR-008 were approved on 2026-11-30 and are **Accepted**: structure/module
boundaries, authentication, seat concurrency, data access/validation, date
representation, booking reference format, and scale/integrations posture.
ADR-005 was revised on 2026-12-01: the approved choices are now the native
MongoDB driver and `express-validator`; Mongoose and Zod are rejected. Affected
docs carry a 2026-12-01 revision note.
ADR-009 was accepted on 2026-12-04: authentication is provided by Better Auth
with MongoDB and three roles (`passenger`, `operator`, `admin`). It **supersedes
ADR-003**; the old JWT/`scrypt`/`tokenVersion` design is kept only for history.
PRD, data-model and API-contract updates for this change are pending operations.
Version pinning remains governed by `AGENTS.md` §2 and roadmap task T-02.
`admin-dashboard.md` records the 2026-12-04 scope amendment for a UI-only admin
dashboard and role-assignment page. ADR-010 is accepted, the privileged
role-change endpoint is implemented and the table page is wired to it. ADR-011
is **Accepted**: the admin list endpoint and user-count table UI are implemented.
ADR-012 is **Accepted**: server-checked route guards and role-filtered sidebar
links are implemented.

## How to add a document

1. Keep it short, concrete, and example-driven.
2. Link it from this index in the same change.
3. For architectural choices, use the ADR format: **Context → Options →
   Decision → Trade-offs → Consequences**.
4. If it changes an API contract, data model, security behavior, or user flow,
   get approval before implementing the corresponding code.
