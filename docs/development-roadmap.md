# Development Roadmap — Railway Ticket Booking System (v1)

> **Status: FINAL — approved 2026-12-01. Implementation in progress as of
> 2026-12-05.** Auth, app shell, login/register, admin dashboard shell,
> role-assignment page and its API endpoint are done; most roadmap tasks remain open.
> **Revision 2026-12-01:** ADR-005 revised — native MongoDB driver +
> `express-validator`; Mongoose and Zod removed.
> Derived from `PRD.md` v1.1 (FINAL), `project-scope.md` v0.3, `user-flows.md`
> v0.3, `architecture.md` v1.0 (FINAL), `database-design.md` v1.0 (FINAL),
> `api-specification.md` v1.1 (FINAL), `openapi.yaml` v1.1 (FINAL),
> `ui-ux-plan.md` v1.0 (FINAL), `security-and-risk-analysis.md` v0.4 (draft,
> all SEC decisions accepted), the ADRs in `adr/` and `AGENTS.md`.
> This roadmap **references** approved requirements; it does not change or
> duplicate them. Relative effort S/M/L is not calendar duration.

**Version:** 1.0 (final) · **Date:** 2026-12-01 · **Scope:** approved v1 only

---

## 0. Planning context and decisions applied

- **Release target:** local demo only (owner decision 2026-12-01). CC-17
  (HTTPS/`Secure` cookie deployment checklist) remains a deployment-time
  requirement only; no hosting/HTTPS infrastructure is in the v1 backlog.
- **Documentation fixes in T-01 are approved:** create implementation-facing
  `data-model.md` and `testing.md`, complete stale setup references, and fix
  wording in `AGENTS.md`/`docs/README.md`/security doc. No approved decision
  changes.
- **UD-07 remains open** (extra search/detail fields). Planning assumption:
  keep the FR-05/FR-06 minimum fields. It does not block the roadmap.
- **Planning assumption:** code and packages did not exist yet at approval.
  Both packages are now scaffolded (2026-12-05).

### Documentation inspection notes (planning prerequisites)
| Finding | Handled by |
| --- | --- |
| `docs/data-model.md` and `docs/testing.md` do not exist | T-01 |
| `docs/getting-started.md` is partial (install/run/test TBD) | T-01, T-04 |
| AGENTS.md still references `api-contract.md` and `docs/decisions/` | T-01 |
| Security doc §1.3/§5.3 still say rate-limit values pending | T-01 |
| Security doc not yet finalized (all SEC decisions accepted) | T-46 |
| No Node/Mongo versions pinned | T-02 |

---

## 1. Requirements traceability summary

No requirement IDs are changed or duplicated. Full detail is in
`requirements-traceability.md`.

| Requirement group | Epics / tasks | Acceptance criteria | Test type |
| --- | --- | --- | --- |
| FR-01, FR-02, FR-03 (register/login/logout) | E-03 / T-13…T-16 | AC-01, AC-02, AC-03, AC-19 | Vitest + Supertest |
| FR-04, FR-05 (search/results) | E-04 / T-20, T-24; E-07 / T-36, T-37 | AC-04, AC-21, AC-23 | Supertest + RTL |
| FR-06 (schedule detail) | E-04 / T-21, T-24; E-07 / T-37 | AC-05 | Supertest + RTL |
| FR-07 (availability) | E-04 / T-22, T-24; E-07 / T-38 | AC-06 | Supertest + RTL |
| FR-08, FR-09 (booking/atomicity) | E-05 / T-25…T-29 | AC-07, AC-08, AC-09 | Vitest + Supertest concurrency |
| FR-10, FR-11 (list/detail own) | E-06 / T-30, T-31; E-07 / T-41 | AC-10, AC-16 | Supertest + RTL |
| FR-12 (cancel) | E-06 / T-32, T-33; E-07 / T-41, T-42 | AC-11, AC-12, AC-22 | Supertest + RTL |
| FR-13 (errors) | E-02 / T-11; E-03 / T-17, T-18; E-07 / T-35; E-08 / T-44 | AC-13 | Supertest negative tests |
| FR-14 (seed inventory) | E-01 / T-05 | AC-04…AC-06 indirect | Seed validation tests |
| FR-15 (booking reference) | E-05 / T-26, T-28 | AC-17 | Vitest + Supertest |
| FR-16, FR-20 (selection/auth expiry) | E-03 / T-15; E-07 / T-35, T-39, T-42 | AC-20, AC-24 | RTL flow tests |
| FR-17 (validation/empty states) | E-04 / T-20, T-24; E-07 / T-36, T-42 | AC-21 | Supertest + RTL |
| FR-18 (repeat cancellation) | E-06 / T-32, T-33; E-07 / T-41, T-42 | AC-22 | Supertest + RTL |
| FR-19 (BDT fares) | E-04 / T-23; E-07 / T-38, T-40, T-41 | AC-23 | Unit + RTL |
| User stories | US-G-01…06 → E-04/E-07; US-P-01…12 → E-03/E-05/E-06/E-07; US-D-01…02 → E-01 | J-01…J-04, ALT-01…12 | RTL + Supertest |

---

## 2. Epic breakdown

| Epic | Title | Outcome | Requirements / AC | Dependencies | Definition of Done |
| --- | --- | --- | --- | --- | --- |
| E-01 | Documentation & environment foundation | Docs complete enough for code; two packages, pinned deps, local Mongo replica set, seed data, test harness | FR-14, NFR-07 / AC-04…06, AC-14 | None | Docs exist and match decisions; typecheck/build/test runnable; seed works; replica set verified |
| E-02 | Database & domain foundations | Typed document definitions, indexes, date helpers, repositories, errors, `express-validator` chains | NFR-01/08/11 / AC-08, AC-13, AC-18 | E-01 | Index introspection passes; invalid/operator payloads rejected; date helper passes near-midnight test |
| E-03 | Identity & session security | Register/login/logout, JWT cookie, tokenVersion, CSRF, rate limits, headers | FR-01…03, FR-13, FR-20 / AC-01…03, AC-16, AC-19, ST-01…05, ST-14…17 | E-02 | Auth/Supertest and security tests pass; no token in JS; helmet/rate limits verified |
| E-04 | Public browsing API | Search, detail, availability, validation/empty states, BDT fares | FR-04…07, FR-17, FR-19 / AC-04…06, AC-21, AC-23 | E-02 | Public endpoints pass AC; no auth required; empty state is `200 data:[]` |
| E-05 | Booking transaction & concurrency | Atomic booking, reference, `409` conflict, no partial booking | FR-08, FR-09, FR-15 / AC-07…09, AC-17, ST-06, ST-13 | E-03, E-04, replica set | Concurrent test proves one winner; unique index present; no orphan reservations |
| E-06 | Personal booking management | List/detail/cancel with ownership, repeat and past-departure handling | FR-10…12, FR-18 / AC-10…12, AC-22, ST-02, ST-07 | E-05 | Ownership tests pass; repeat cancel graceful; seats released atomically |
| E-07 | Frontend shell & user flows | All v1 pages, components, drafts, loading/empty/error states | FR-01…20 via UI / AC-03,04,05,06,07,10,11,12,20,21,22,23,24 | E-03…E-06 | RTL tests cover main journeys; responsive/a11y rules applied |
| E-08 | Verification & release readiness | Full test suite, security checklist, docs sync, backup dry run, release checklist | NFR-06/07/09, CC-01…18 / AC-14, AC-15, ST-01…17 | E-02…E-07 | All AC pass; security tests pass; docs final; no payment/admin code present |

Detailed task definitions are in `implementation-backlog.md`.

---

## 3. Implementation order

1. **Docs and setup first** (T-01…T-06): docs-first rule; replica set is mandatory for transactions.
2. **Schemas, indexes, dates, repositories** (T-07…T-12): everything depends on typed data access and Asia/Dhaka helpers.
3. **Public read API** (T-20…T-24): no auth dependency; validates seed and date logic early.
4. **Identity and platform security** (T-13…T-19): booking must not be exposed before auth, CSRF, rate limits and error handling exist.
5. **Booking core** (T-25…T-29): depends on auth, transactions, seat uniqueness and reference generation.
6. **Personal management** (T-30…T-33): depends on booking records and ownership.
7. **Frontend flows** (T-34…T-42): depends on stable API contracts; draft preservation needs auth pages.
8. **Verification and release** (T-43…T-48): security and docs evidence before calling v1 done.

**Critical dependency:** do not start booking tasks before the replica set and unique reservation index exist (AC-08).

---

## 4. Sprint planning (duration provisional)

| Sprint | Goal | Tasks | Deliverables | Completion criteria |
| --- | --- | --- | --- | --- |
| SP-0 | Docs and toolchain ready | T-01…T-06 | Docs created/fixed, packages, env config, replica set, seed, test harness | Typecheck + sample tests green; seed works |
| SP-1 | Domain and public API | T-07…T-12, T-20…T-24 | Schemas, indexes, helpers, three public endpoints | AC-04/05/06/21/23 Supertest green |
| SP-2 | Secure identity | T-13…T-19 | Register/login/logout, middleware, CSRF, rate limits, headers | AC-01/02/03/16/19 + ST-01…05/14…17 green |
| SP-3 | Safe booking core | T-25…T-29 | Booking service, reference generator, transaction, API | AC-07/08/09/17 + ST-06/13 green |
| SP-4 | Management API + frontend base | T-30…T-38 | List/detail/cancel API, app shell, search/detail/seat pages | AC-10…12/22 API green; RTL smoke for J-01/J-02 |
| SP-5 | Complete user flows | T-39…T-42 | Auth pages with draft, confirmation, dashboard, cancel UI | AC-20/24 + RTL J-03/J-04 green |
| SP-6 | Verification and release readiness | T-43…T-48 | Full suite, security evidence, docs sync, backup dry run, release checklist | All AC pass; release blockers verified |

No calendar dates or full-time availability assumed.

---

## 5. Milestones and timeline

| Milestone | Outcome | Tasks | Completion condition |
| --- | --- | --- | --- |
| M0 Documentation ready | Docs-first prerequisites satisfied | T-01…T-06 | `data-model.md`, `testing.md`, setup docs exist; test harness works |
| M1 Public demo data readable | Guest can search/view schedule/availability via API | T-07…T-12, T-20…T-24 | AC-04/05/06/21/23 pass |
| M2 Secure sessions | Auth and platform security controls working | T-13…T-19 | AC-01/02/03/16/19 and auth security tests pass |
| M3 Booking works safely | Atomic booking with conflict handling | T-25…T-29 | AC-07/08/09/17 pass; no partial bookings |
| M4 Passenger flows complete | Full UI journeys available | T-30…T-42 | All user journeys and RTL flows pass |
| M5 Release candidate | v1 verified, documented, scoped | T-43…T-48 | All AC, ST checks and release checklist pass |

**Effort vs duration:** S/M/L are relative implementation effort, not days. Calendar duration depends on team size and availability, which are not stated.

---

## 6. Testing and security mapping

Testing stack: **Vitest** for services/rules, **Supertest** for API, **React Testing Library** for flows. No other runner.

| Control / risk | Implementation task | Verification |
| --- | --- | --- |
| CC-01 auth on private routes | T-15, T-28, T-30…T-32 | ST-01 (AC-16) |
| CC-02 ownership / 404 masking | T-31, T-32 | ST-02 (AC-10) |
| CC-03/04 cookie + tokenVersion | T-14, T-15, T-16 | AC-03, ST-03/04 |
| CC-05 CSRF Origin | T-17 | ST-05, ST-17 |
| CC-06/07 validation + no mass assignment/injection | T-10, T-11, T-12 | ST-08/09, AC-13 |
| CC-08 unique index + transaction | T-08, T-27 | ST-06, AC-08/09 |
| CC-09 error envelope | T-11 | AC-13, ST-11 |
| CC-10 secrets/log redaction | T-03, T-19 | ST-12, repo scan |
| CC-11 Asia/Dhaka | T-09, T-32 | AC-18, ST-10 |
| CC-12 pinned deps | T-02 | Manifest audit |
| CC-13/15/16 limits, body size, 429 | T-18 | ST-14/15/16 |
| CC-14 accepted duplicate risk | T-38, T-28 | ST-13 documents behavior |
| CC-17 deployment checklist | T-19, T-48 | Local demo only — deployment-time note |
| CC-18 backup/restore | T-47 | Restore dry run |
| Concurrent booking | T-27, T-29 | AC-08, ST-06 |
| Booking ownership | T-31, T-33 | AC-10, ST-02 |
| Cancellation | T-32, T-33, T-41 | AC-11/12/22, ST-07 |

---

## 7. Out-of-v1 boundary

The following are explicitly **not** in this roadmap: payment endpoints or verification, refunds, invoices, admin/staff roles, inventory mutation APIs, schedule editing, visual seat maps, waitlists/quotas, return journeys, co-passenger details, notifications, QR/PDF tickets, mobile apps, password reset, email verification, deployment automation and production monitoring (PRD §8, project-scope §4, SEC-08/SEC-09).

---

## 8. Open items that could affect planning

| Item | Status | Planning impact |
| --- | --- | --- |
| UD-07 extra search/detail fields | Open | Plan uses FR-05/FR-06 minimum; additions would change T-20/T-37/T-42 |
| Release target | Resolved: local demo only | No HTTPS deployment task in v1 |
| Node/Mongo exact versions | To decide in T-02 | Needed before install; no planning blocker |
| Sprint length / team availability | Unknown | Effort S/M/L only; no calendar schedule |
| Security document finalization | Draft, all decisions accepted | Not a planning blocker; finalize separately |

---

## 9. Approval

Approved by the owner on 2026-12-01 as **FINAL v1.0**, together with
`requirements-traceability.md` and `implementation-backlog.md`. No application
code has been written and no next stage has been started.
