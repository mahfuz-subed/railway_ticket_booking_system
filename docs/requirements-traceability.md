# Requirements Traceability — Railway Ticket Booking System

> **Status: FINAL — approved 2026-12-01; implementation in progress as of
> 2026-12-05.** This cross-reference is unchanged; see `admin-dashboard.md`
> and ADR-010 for the documented scope additions.
> This document cross-references approved IDs from `PRD.md` v1.1,
> `user-flows.md` v0.3 and `security-and-risk-analysis.md` v0.4 to roadmap
> epics, tasks and tests. It **does not create, change or duplicate**
> requirements. Source of truth remains the approved documents.

**Version:** 1.0 (final) · **Date:** 2026-12-01 · **Companion:**
`development-roadmap.md`, `implementation-backlog.md`

---

## 1. Functional requirements → epics, tasks and tests

| FR | Short label | Epic | Tasks | Acceptance criteria | Verification |
| --- | --- | --- | --- | --- | --- |
| FR-01 | Register account | E-03 | T-13 | AC-01, AC-02, AC-19 | Vitest hash/uniqueness; Supertest register |
| FR-02 | Login with JWT cookie | E-03 | T-14, T-15 | AC-03 | Supertest login/auth |
| FR-03 | Logout with server invalidation | E-03 | T-16 | AC-03 | Token replay test |
| FR-04 | Guest train search | E-04 | T-20, T-24 | AC-04 | Supertest search |
| FR-05 | Search result fields | E-04 | T-20, T-24 | AC-04, AC-23 | Supertest response shape |
| FR-06 | Train detail/schedule | E-04 | T-21, T-24 | AC-05 | Supertest ordered stops |
| FR-07 | Seat availability | E-04 | T-22, T-24 | AC-06 | Supertest derived seats |
| FR-08 | Create booking 1–6 seats | E-05 | T-25, T-28 | AC-07 | Vitest rules + Supertest create |
| FR-09 | Atomic reservation | E-05 | T-27, T-29 | AC-08 | Concurrency test |
| FR-10 | List own bookings | E-06 | T-30 | AC-10, AC-16 | Supertest ownership |
| FR-11 | Own booking detail | E-06 | T-31 | AC-10 | Supertest 404 masking |
| FR-12 | Cancel whole booking | E-06 | T-32, T-33 | AC-11, AC-12 | Supertest cancel |
| FR-13 | Structured errors | E-02, E-03, E-08 | T-11, T-17, T-18, T-44 | AC-13 | Negative API tests |
| FR-14 | Seeded inventory | E-01 | T-05 | AC-04…AC-06 indirect | Seed validation test |
| FR-15 | Booking reference | E-05 | T-26, T-28 | AC-17 | Vitest format + Supertest |
| FR-16 | Preserve selection through auth | E-07 | T-35, T-39 | AC-20 | RTL flow test |
| FR-17 | Validation + empty states | E-04, E-07 | T-20, T-24, T-36, T-42 | AC-21 | Supertest + RTL |
| FR-18 | Graceful repeat cancellation | E-06, E-07 | T-32, T-33, T-41, T-42 | AC-22 | Supertest + RTL |
| FR-19 | BDT fare display | E-04, E-07 | T-23, T-38, T-40, T-41 | AC-23 | Unit + RTL |
| FR-20 | Token expiry mid-booking redirect | E-03, E-07 | T-15, T-35, T-42 | AC-24 | RTL 401 redirect |

---

## 2. Use cases / user stories → epics, tasks and tests

| User story | Epic | Tasks | AC | Test |
| --- | --- | --- | --- | --- |
| US-G-01 search trains | E-04/E-07 | T-20, T-36 | AC-04 | Supertest + RTL |
| US-G-02 compare BDT fares | E-04/E-07 | T-20, T-23, T-36, T-37 | AC-04, AC-23 | Supertest + RTL |
| US-G-03 view schedule | E-04/E-07 | T-21, T-37 | AC-05 | Supertest + RTL |
| US-G-04 view numbered seats | E-04/E-07 | T-22, T-38 | AC-06 | Supertest + RTL |
| US-G-05 auth prompt to book | E-03/E-07 | T-15, T-39 | AC-16, AC-20 | RTL |
| US-G-06 helpful validation/empty | E-04/E-07 | T-20, T-24, T-36, T-42 | AC-21 | Supertest + RTL |
| US-P-01 register | E-03 | T-13 | AC-01, AC-19 | Supertest |
| US-P-02 login/cookie | E-03 | T-14, T-15 | AC-03 | Supertest |
| US-P-03 logout invalidation | E-03 | T-16 | AC-03 | Token replay |
| US-P-04 choose 1–6 seats | E-05/E-07 | T-25, T-28, T-38 | AC-07, AC-08 | Vitest + RTL |
| US-P-05 reference | E-05 | T-26, T-28, T-40 | AC-17 | Vitest + RTL |
| US-P-06 list own bookings | E-06/E-07 | T-30, T-41 | AC-10 | Supertest + RTL |
| US-P-07 cancel before departure | E-06/E-07 | T-32, T-41 | AC-11, AC-12 | Supertest + RTL |
| US-P-08 clear errors | E-02/E-03/E-07 | T-11, T-35, T-42 | AC-13 | Negative tests |
| US-P-09 preserve selection | E-07 | T-35, T-39 | AC-20 | RTL |
| US-P-10 token expiry recovery | E-07 | T-35, T-42 | AC-24 | RTL |
| US-P-11 graceful repeat cancel | E-06/E-07 | T-32, T-41, T-42 | AC-22 | Supertest + RTL |
| US-P-12 BDT fare | E-04/E-07 | T-23, T-38, T-40, T-41 | AC-23 | Unit + RTL |
| US-D-01 deterministic seed | E-01 | T-05 | AC-04…06 indirect | Seed test |
| US-D-02 read-only inventory API | E-01/E-02 | T-05, T-10 | BR-12 | Endpoint inventory check |

Journey coverage: J-01 (T-20…T-22, T-36/T-37), J-02 (T-25…T-28, T-38/T-39/T-40), J-03 (T-30…T-33, T-41), J-04 (T-13…T-16, T-39). Alternative flows ALT-01…ALT-12 map to T-20, T-36, T-38, T-39, T-32, T-42.

---

## 3. Acceptance criteria → implementation and verification

| AC | Covered by tasks | Verification |
| --- | --- | --- |
| AC-01 | T-13 | Supertest register; hash never returned |
| AC-02 | T-13 | Supertest duplicate email → 409 |
| AC-03 | T-14, T-15, T-16 | Supertest login/logout/replay |
| AC-04 | T-20, T-24, T-36, T-37 | Supertest search + RTL J-01 |
| AC-05 | T-21, T-24, T-37 | Supertest detail + RTL |
| AC-06 | T-22, T-24, T-38 | Supertest availability + RTL |
| AC-07 | T-25, T-28, T-38 | Vitest rules + Supertest + RTL |
| AC-08 | T-08, T-27, T-29 | Concurrent Supertest ST-06 |
| AC-09 | T-27, T-29 | Non-overlapping segment conflict test |
| AC-10 | T-30, T-31, T-33, T-41 | Ownership Supertest ST-02 + RTL |
| AC-11 | T-32, T-33, T-41 | Cancellation transaction test |
| AC-12 | T-32, T-33, T-41 | Past-departure rejection test |
| AC-13 | T-11, T-12, T-44 | Malformed payload negative tests |
| AC-14 | T-43, T-44, T-48 | Full test suite green |
| AC-15 | T-01, T-46 | Documentation review checklist |
| AC-16 | T-15, T-28, T-30…T-32 | ST-01 guest access rejected |
| AC-17 | T-26, T-28, T-40 | Reference format/uniqueness tests |
| AC-18 | T-09, T-32, T-45 | Near-midnight Asia/Dhaka test |
| AC-19 | T-13 | Short-password validation test |
| AC-20 | T-35, T-39 | RTL preserved-selection flow |
| AC-21 | T-20, T-24, T-36, T-42 | Validation/empty Supertest + RTL |
| AC-22 | T-32, T-33, T-41, T-42 | Repeat-cancel ST-07 |
| AC-23 | T-23, T-38, T-40, T-41 | BDT format unit + RTL |
| AC-24 | T-15, T-35, T-42 | RTL 401 redirect + preserved draft |

---

## 4. Security controls and risks → tasks and tests

| Control / risk | Tasks | Tests |
| --- | --- | --- |
| CC-01 auth on private routes | T-15, T-28, T-30…T-32 | ST-01, AC-16 |
| CC-02 ownership / RK-05 | T-31, T-32, T-33 | ST-02, AC-10 |
| CC-03/04 cookie + tokenVersion | T-14, T-15, T-16 | AC-03, ST-03/04 |
| CC-05 CSRF Origin / RK-04 | T-17 | ST-05, ST-17 |
| CC-06/07 validation, no mass assignment or injection / RK-08, RK-09 | T-10, T-11, T-12 | ST-08/09, AC-13 |
| CC-08 unique index + transaction / RK-06 | T-08, T-27, T-29 | ST-06, AC-08/09 |
| CC-09 generic errors / RK-10 | T-11 | AC-13, ST-11 |
| CC-10 secrets and redaction / RK-11 | T-03, T-19 | ST-12, repo scan |
| CC-11 Asia/Dhaka / RK-14 | T-09, T-32, T-45 | AC-18, ST-10 |
| CC-12 pinned deps / RK-17 | T-02 | Manifest audit |
| CC-13/15/16 limits, body size, 429 / RK-01, RK-18 | T-18 | ST-14/15/16 |
| CC-14 accepted duplicate risk / RK-07 | T-28, T-38 | ST-13 (documented behavior) |
| CC-17 deployment checklist / RK-12 | T-19, T-48 | Local demo only — note in release checklist |
| CC-18 backup/restore / RK-16 | T-47 | Restore dry run |
| RK-02, RK-03, RK-13, RK-15, RK-19, RK-20 | Accepted/future risks; no v1 implementation task | Documented in security analysis |

---

## 5. Traceability notes

- Every FR-01…FR-20 and AC-01…AC-24 has at least one task and one verification.
- No payment, admin/operator or future-phase ID is mapped to a v1 task.
- UD-07 remains open; traceability assumes the FR-05/FR-06 minimum fields.
- This document is a cross-reference only; conflicts should be resolved in the
  approved source documents, not here.

## 6. Approval

Approved by the owner on 2026-12-01 as **FINAL v1.0** alongside the development
roadmap and implementation backlog. No requirement was added or changed.
