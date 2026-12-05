# Project Scope — Railway Ticket Booking System

> **Status: DRAFT for review (v0.3).** Derived from `PRD.md` (FINAL, v1.1). This
> document organises scope; it does **not** create new requirements.
> **Revision 2026-12-01:** UD-08 reflects revised ADR-005 (native driver +
> `express-validator`).
> **Revision 2026-12-04:** ADR-009 adds `operator` and `admin` role values. New
> accounts remain passengers; role-management screens are a future operation.
> **Revision 2026-12-05:** an owner-requested scope addition implements an
> unprotected admin dashboard and one role-assignment endpoint
> (`admin-dashboard.md`, ADR-010). Inventory CRUD and operator screens remain
> out of scope.
> **Revision 2026-12-05 (proposed):** `operator-train-form.md` adds a UI-only
> train entry form for operators. It collects data and previews it locally; no
> write API, inventory CRUD or database call is included.
> **Revision 2026-12-05 (proposed):** ADR-013 adds one create-only write API for
> trains, recording the session user as `createdBy`. Edit/delete/read-own remain
> future work; admin override is recorded but not implemented yet.
> Owner
> decisions of 2026-11-30 are recorded in §7; the five that added v1 behaviour
> were incorporated into PRD v1.1 as FR-16…FR-20, BR-17…BR-20 and AC-20…AC-24.
> ADR-001…ADR-008 were accepted, and AMB-09 assumptions were confirmed, on
> 2026-11-30; all database-design flags DD-01…DD-14 are resolved in
> `database-design.md` v1.0. UD-07 is the only open product item.

**Version:** 0.3 · **Date:** 2026-11-30 · **Source of truth:** `docs/PRD.md` v1.1

---

## 1. Scope model

| Layer | Meaning | Authority |
| --- | --- | --- |
| **MVP (v1)** | Approved P0 features FR-01…FR-20 with BR-01…BR-20 and AC-01…AC-24 in `PRD.md` v1.1. | Authoritative; architectural decisions accepted in ADR-001…ADR-008. |
| **Later phases** | Candidate capabilities grouped for discussion. | Phase placement for payments (3) and management (4) decided; features inside them remain unapproved. |
| **Out of scope** | Items excluded by `PRD.md` §8 and confirmed or extended by §7. | Authoritative exclusion — do not implement. |

---

## 2. MVP definition

The MVP is the P0 set FR-01…FR-20 with BR-01…BR-20, NFR-01…NFR-11 and
AC-01…AC-24. There are **no P1 requirements** in the PRD.

### 2.1 MVP capability map

| Capability | Requirements | Included behaviour | Acceptance traces |
| --- | --- | --- | --- |
| Account basics | FR-01, FR-02, FR-03, FR-20, BR-14, BR-20 | Register, login with JWT in httpOnly cookie, logout with server-side invalidation. Token expiry mid-booking → login redirect with clear message and preserved recoverable form data. | AC-01, AC-02, AC-03, AC-19, AC-24 |
| Searching | FR-04, FR-05, FR-17 | Guest-accessible search by origin, destination, date; minimum result fields; helpful validation messages and helpful empty-results state. | AC-04, AC-21 |
| Scheduling (view only) | FR-06, BR-12 | Guest-accessible ordered stops with departure/arrival times. **Editing schedules confirmed out of v1; Phase 4.** | AC-05 |
| Seat selection | FR-07, FR-08, FR-16, BR-03, BR-18 | Guest views availability; passenger chooses from a **numbered list** (visual map out of scope). Selected train/date/class/seats preserved through login/registration. | AC-06, AC-07, AC-20 |
| Booking | FR-08, FR-09, FR-15, FR-19, BR-01/02/04/05/11/15/17 | Atomic reservation of chosen seats; server-derived **informational** fare displayed in **BDT (৳)**; unique human-readable reference. No payment step. | AC-07, AC-08, AC-09, AC-17, AC-23 |
| Personal booking management | FR-10, FR-11, FR-12, FR-18, BR-07/08/10/19 | List/view own bookings; cancel whole booking before departure; repeated cancellation rejected gracefully. | AC-10, AC-11, AC-12, AC-22 |
| Errors and access control | FR-13, FR-17, BR-09, BR-13, BR-14 | Structured validation/conflict errors; public reads vs private booking endpoints; token validation; helpful validation and empty states. | AC-13, AC-16, AC-21 |
| Seed inventory | FR-14, BR-12 | Developer-run seed script creates trains/stops/seats/fares; API read-only for inventory. | AC-04–AC-06 (indirect) |
| Quality baseline | NFR-01…NFR-11 | DB-level anti-double-booking, security, determinism, Asia/Dhaka date handling, tests, docs. | AC-08, AC-14, AC-15, AC-18 |

### 2.2 MVP exit criteria
- All acceptance criteria AC-01…AC-24 pass.
- ADR-001…ADR-008 are accepted and the corresponding docs (`api-contract.md`, `data-model.md`) exist and match the code.
- `api-contract.md`, `data-model.md`, `testing.md` and `getting-started.md` exist and match the code (NFR-07).
- No out-of-scope item from §4 has been implemented "for free".

---

## 3. Later phases (candidate capabilities)

Grouping proposals only. Phase placement for payments and railway management is **decided** (§7); features inside them remain unapproved and need their own PRD amendments.

### Phase 2 — Account continuity *(candidate)*
- Password reset and email verification (deferred by D-05).
- Richer search and train-detail fields beyond the FR-05/FR-06 minimum (UD-07).

**Moved into v1 by owner decision:** helpful validation/empty states (FR-17), selection preservation (FR-16), token-expiry handling (FR-20), BDT fares (FR-19), repeat-cancellation rejection (FR-18). **Confirmed not planned:** visual seat maps (AMB-02).

### Phase 3 — Payments *(candidate, not in v1 — confirmed)*
- Fare checkout, payment capture, payment status, refunds on cancellation, invoices/receipts.
- **Currently out of scope:** PRD §8 and BR-11 — no money is collected, calculated, refunded, or recorded; fares are informational and in BDT.

**Depends on:** MVP booking and cancellation being stable.
**Decisions still required:** provider vs simulated payment, refund policy, whether payment becomes a prerequisite for confirmation, status values beyond BR-10. **None decided.**
**Ordering:** confirmed **before** Phase 4.

### Phase 4 — Railway management *(candidate, not in v1 — confirmed)*
- Admin/staff **screens and APIs**; inventory CRUD for trains, routes, stops, schedules, fares, seats. (Role values themselves are already in the model — ADR-009.)
- Would replace or augment the seed script (FR-14, BR-12). Schedule **editing** belongs here; viewing remains in v1 (AMB-01).

**Currently out of scope:** inventory CRUD screens/APIs and operator/staff screens. The `operator` and `admin` role values exist in the model (ADR-009); the UI-only dashboard and privileged role-assignment endpoint are the documented exception (ADR-010, `admin-dashboard.md`).
**Depends on:** Phase 3, as decided by the owner.
**Decisions still required:** operator/admin permissions, approval workflow for schedule changes, whether edits affect existing bookings, audit history. The role set itself is recorded in PRD §2 and ADR-009.

### Phase 5 — Advanced railway operations *(candidate, not in v1)*
- Waitlists, quotas/RAC, return journeys, multi-train connections, co-passenger details, notifications, QR/PDF tickets, mobile apps, deployment and monitoring.

**Depends on:** earlier phases as applicable. Each topic needs a separate PRD amendment.

---

## 4. Out-of-scope features

Source: `PRD.md` §8 plus confirmed owner decisions in §7.

| Topic | Excluded items | Why | Possible phase |
| --- | --- | --- | --- |
| Payments | Processing, calculation engines, refunds, invoices, financial records | BR-11, C-02; confirmed AMB-03 | Phase 3 *(unapproved)* |
| Railway management | Admin/staff roles, train/route/schedule/fare/seat management UI or API | C-01, BR-12; confirmed AMB-04 | Phase 4 *(unapproved, after payments)* |
| Schedule editing | Creating/changing stops or times | AMB-01 — viewing only in v1 | Phase 4 *(unapproved)* |
| Visual seat maps | Coach diagrams and visual seat picking | AMB-02 — numbered list confirmed | Not planned |
| Capacity rules | Waitlists, quotas/RAC, seat preferences beyond class | PRD §8 | Phase 5 *(unapproved)* |
| Itineraries | Return trips, multi-leg/multi-train journeys, connections | A-01 confirmed (one-way v1) | Phase 5 *(unapproved)* |
| Passengers on a booking | Co-passenger names, groups > 6, booking for others | A-02, BR-02 | Phase 5 *(unapproved)* |
| Cancellation variants | Partial cancellation of individual seats | D-02 — all-or-nothing | Not planned |
| Fulfilment | Notifications, QR tickets, PDFs, printing | PRD §8 | Phase 5 *(unapproved)* |
| Platforms | Mobile native apps, third-party login | PRD §8 | Phase 5 *(unapproved)* |
| Account recovery | Email verification, password reset | D-05 — deferred | Phase 2 *(unapproved)* |
| Operations | Deployment automation, production monitoring, load targets | C-04, D-07 | Not planned |

---

## 5. Feature priorities and dependencies

### 5.1 Priority definitions
- **P0 (MVP):** approved, required for v1. Source: `PRD.md` §3 (v1.1).
- **P1:** "deferrable with approval" per PRD. **No P1 items exist today.**
- **Candidate:** future-phase proposal; unapproved.
- **Blocked:** only by the still-open UD-07 / AMB-09 assumptions, not by ADRs (all accepted).

### 5.2 Dependency graph (MVP)

```mermaid
flowchart LR
    subgraph BlockingDecisions[Decisions now accepted - ADR-003/004/006/007/008]
        DA[UD-01 + UD-11<br/>auth + CSRF]
        DC[UD-02<br/>atomicity mechanism]
        DD[UD-06<br/>reference format]
        DT[UD-10<br/>date wire format]
        DO[UD-08<br/>native driver + express-validator]
    end

    FR14[FR-14 seed inventory] --> FR04[FR-04 search]
    FR04 --> FR05[FR-05 results]
    FR05 --> FR06[FR-06 schedule / stops]
    FR06 --> FR07[FR-07 availability]
    FR07 --> FR08[FR-08 create booking]
    FR01[FR-01 register] --> FR02[FR-02 login]
    FR02 --> FR08
    FR02 --> FR03[FR-03 logout]
    FR08 --> FR09[FR-09 atomic reservation]
    FR09 --> FR15[FR-15 booking reference]
    FR15 --> FR10[FR-10 list own bookings]
    FR15 --> FR11[FR-11 booking detail]
    FR11 --> FR12[FR-12 cancel whole booking]
    FR08 --> FR13[FR-13 errors / conflicts]
    FR17[FR-17 validation + empty states] --> FR04
    FR16[FR-16 selection preservation] --> FR08
    FR20[FR-20 token expiry] --> FR08
    FR19[FR-19 BDT fares] --> FR05
    FR18[FR-18 repeat cancellation] --> FR12

    DA --> FR02
    DA --> FR03
    DA --> FR08
    DA --> FR20
    DC --> FR08
    DC --> FR09
    DD --> FR15
    DT --> FR04
    DT --> FR06
    DT --> FR07
    DO --> FR14
```

### 5.3 Decision status

| Decision | Status | Source |
| --- | --- | --- |
| UD-02 — MongoDB atomicity mechanism | Resolved | ADR-004 (accepted): unique index + transaction; replica set required. |
| UD-01 + UD-11 — token revocation, cookie config, CSRF | Resolved | ADR-003 (accepted): httpOnly cookie + `tokenVersion` + Origin check. |
| UD-06 — booking reference format | Resolved | ADR-007 (accepted): `RTB-YYYYMMDD-XXXXXX`. |
| UD-10 — date/time wire format and library | Resolved | ADR-006 (accepted): `YYYY-MM-DD` + local times + Luxon. |
| UD-08 — database driver / validation library | Resolved | ADR-005 revised 2026-12-01: native MongoDB driver + `express-validator`. |
| UD-07 — extra result/detail fields | **Open** | Keep the documented FR-05/FR-06 minimum until confirmed. |

### 5.4 Delivery order (proposed, not a schedule)
1. Confirm UD-07 (extra search/detail fields); ADRs, AMB-09 and all DD-01…DD-14 flags are resolved.
2. Seed inventory and public read path: FR-14 → FR-04 → FR-05 → FR-06 → FR-07, with FR-17 helpful validation/empty states and FR-19 BDT fares.
3. Identity: FR-01 → FR-02 → FR-03 → FR-20, with FR-16 selection preservation.
4. Booking: FR-08 → FR-09 → FR-15.
5. Personal management: FR-10 → FR-11 → FR-12 → FR-18.
6. Cross-cutting: FR-13, NFR-01…NFR-11, documentation in `docs/`.

This order follows dependencies; it is not a commitment of dates or effort.

---

## 6. Topic coverage summary

| Requested topic | MVP status | Where defined |
| --- | --- | --- |
| Searching | **Included** (FR-04, FR-05, FR-17) | §2.1; `user-flows.md` J-01 |
| Scheduling (viewing stops/times) | **Included** (FR-06) | §2.1; `user-flows.md` J-01 |
| Scheduling (creating/editing) | **Out of scope** — Phase 4, after payments | §3 Phase 4, §4; AMB-01 |
| Seat selection (numbered list) | **Included** (FR-07, FR-08, FR-16), preserved through login | §2.1; `user-flows.md` J-02; AMB-02/AMB-05 |
| Seat selection (visual coach map) | **Out of scope**, confirmed | §4; AMB-02 |
| Booking | **Included** (FR-08, FR-09, FR-15, FR-19, FR-20), BDT fares, no payment | §2.1; `user-flows.md` J-02; AMB-11/AMB-12 |
| Payment | **Out of scope** — Phase 3 only, confirmed | §3 Phase 3, §4; BR-11; AMB-03 |
| Cancellation (whole booking) | **Included** (FR-12, FR-18), repeat rejection graceful | §2.1; `user-flows.md` J-03; AMB-08 |
| Cancellation (partial seats / refunds) | **Out of scope** / Phase 3 | D-02; AMB-03 |
| Railway management | **Out of scope** — Phase 4, after payments | §3 Phase 4, §4; C-01; AMB-04 |

---

## 7. Ambiguity decisions (owner, 2026-11-30)

| ID | Decision | Status | Consequence / PRD trace |
| --- | --- | --- | --- |
| AMB-01 | **Viewing only in v1; editing later.** | Resolved | FR-06 stays; editing is Phase 4. No v1 PRD change needed. |
| AMB-02 | **Numbered list, not visual map.** | Resolved | FR-07/FR-08 UI is a numbered list; visual map out of scope. No v1 PRD change needed. |
| AMB-03 | **Phase 3 only; no payment in v1.** | Resolved | BR-11/C-02 stand. Phase 3 stays a placeholder. |
| AMB-04 | **Phase 4, after payments.** | Resolved | Phase order fixed: Phase 3 → Phase 4. Roles remain unapproved. |
| AMB-05 | **Preserve selected train and seats after login.** | Resolved | Incorporated in PRD v1.1: **FR-16, BR-18, AC-20**. |
| AMB-06 / AMB-07 | **Show helpful validation and empty states.** | Resolved | Merged into one decision; PRD v1.1: **FR-17, AC-21**. Covers no-results, invalid dates, origin = destination. |
| AMB-08 | **Reject repeated cancellation gracefully.** | Resolved | PRD v1.1: **FR-18, BR-19, AC-22**. |
| AMB-11 | **BDT (৳).** | Resolved | PRD v1.1: **FR-19, BR-17, AC-23**. |
| AMB-12 | **Redirect to login with a clear message; preserve recoverable booking form data.** | Resolved | PRD v1.1: **FR-20, BR-20, AC-24**. |
| AMB-09 | PRD assumptions A-01, A-02, A-04, A-05, A-08. | Resolved | Confirmed by owner on 2026-11-30; A-08 sets origin-stop departure as the cancellation cutoff. |
| AMB-10 | Booking reference format (UD-06) and date wire format (UD-10). | Resolved | ADR-007 and ADR-006 accepted on 2026-11-30. |

**Net effect:** all AMB flags are resolved — nine incorporated into PRD v1.1,
AMB-09 assumptions confirmed, and AMB-10 resolved by ADR-006/007. The only open
product item is UD-07 (exact search/detail fields).

---

## 8. Governing rules reminder

- No scope expansion without a PRD amendment and explicit owner approval (`PRD.md` C-06).
- Accepted ADRs in §5.3 are binding; changing one requires a new ADR and approval.
- Any change to API contract, data model, security behaviour, or user flow updates the matching doc in the same change (`PRD.md` NFR-07).
- See `user-flows.md` for journeys, alternatives, and failure behaviour aligned with these decisions.
