# Implementation Backlog — Railway Ticket Booking System (v1)

> **Status: FINAL — approved 2026-12-01; implementation in progress as of
> 2026-12-05.** Task IDs below remain stable references. Completed work so far
> is client/server scaffolding, Better Auth, the app shell and the admin
> dashboard/role-assignment flow documented in `admin-dashboard.md` and ADR-010.
> **Revision 2026-12-01:** ADR-005 revised — T-07/T-10/T-12 use the native
> MongoDB driver and `express-validator` (no Mongoose/Zod).
> Task IDs T-01…T-48 are stable references from `development-roadmap.md`.
> This backlog contains only approved v1 work. Effort is relative (S/M/L),
> not calendar duration. Related IDs refer to `PRD.md` v1.1,
> `user-flows.md` v0.3 and `security-and-risk-analysis.md` v0.4.

**Version:** 1.0 (final) · **Date:** 2026-12-01

---

## E-01 — Documentation & environment foundation

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | Close documentation gaps | Create implementation-facing `data-model.md` and `testing.md`; fix stale AGENTS/docs README/security wording; keep `getting-started.md` partial | E-01 | NFR-07, AC-15 | — | P0 | M | Docs-first prerequisites met | Docs exist; no approved decision changed | Doc review checklist |
| T-02 | Create two packages | `client/` and `server/`, TS strict, exact pinned versions, lockfiles, no monorepo tooling | E-01 | C-05, ADR-002 | T-01 | P0 | M | Two independent packages | Typecheck/build green; manifest audit | Build + dependency audit |
| T-03 | Environment config | `.env.example`, startup validation for JWT secret, Mongo URI, client origin | E-01 | AGENTS §3.8, CC-10 | T-02 | P0 | S | Secrets externalized | No secret committed | Missing-env unit test |
| T-04 | Local Mongo replica set | Configure single-node replica set; document commands in `getting-started.md` | E-01 | ADR-004 | T-02 | P0 | M | Transactions available locally | Transaction smoke check works | Manual smoke test |
| T-05 | Deterministic seed script | Seed stations, trains, stops, seats, fares; read-only through API | E-01 | FR-14, US-D-01/02 | T-04 | P0 | M | Demo inventory present | AC-04…06 data available | Seed validation test |
| T-06 | Test harness | Vitest, Supertest app factory, RTL, isolated test DB | E-01 | NFR-06, AC-14 | T-02 | P0 | M | Runnable test commands | Sample tests pass; test DB isolated | Harness smoke tests |

## E-02 — Database & domain foundations

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-07 | Native-driver collection types | Six typed document interfaces + index setup; no ODM | E-02 | DB design §4, ADR-005 revised | T-01, T-03 | P0 | L | Typed persistence model | Interfaces/indexes match approved design | Type/index unit tests |
| T-08 | Indexes | Unique email collation, train number, seat identity, booking reference, reservation compound, search index | E-02 | NFR-01, AC-08/17 | T-07 | P0 | S | DB enforces invariants | Index introspection passes | Duplicate insert rejected |
| T-09 | Date/time helpers | Asia/Dhaka calendar dates, `HH:mm` local times, UTC audit timestamps | E-02 | BR-16, AC-18, ADR-006 | T-03 | P0 | M | No date shifting | Near-midnight case passes | Vitest timezone test |
| T-10 | Repository layer | Typed native-driver queries, explicit field allow-lists, no raw user filters | E-02 | BR-07, T-08 | T-07 | P0 | M | No mass assignment/injection | Operator payload rejected | ST-09 |
| T-11 | Error middleware | Centralized error types, `{error:{code,message}}`, no stack | E-02 | FR-13, AC-13 | T-03 | P0 | S | Consistent errors | No raw DB details returned | AC-13 negative test |
| T-12 | `express-validator` chains | Boundary validation for bodies, queries, params; normalized error details | E-02 | ADR-005 revised, AC-13 | T-07 | P0 | M | Validated inputs | Invalid shapes rejected; error envelope correct | Validation unit tests |

## E-03 — Identity & session security

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-13 | Register | scrypt hash, unique email, session cookie | E-03 | FR-01, AC-01/02/19 | T-09…T-12 | P0 | M | Account creation works | Happy/duplicate/short password pass | Supertest |
| T-14 | Login | Generic credential error, httpOnly JWT cookie | E-03 | FR-02, AC-03 | T-13 | P0 | M | Session issued | No email enumeration | Supertest AC-03 |
| T-15 | Auth middleware | Verify signature, expiry, `tokenVersion` on protected routes | E-03 | FR-02, AC-03/16 | T-14 | P0 | M | Protected routes guarded | ST-01/03/04 pass | Supertest security tests |
| T-16 | Logout | Increment `tokenVersion`, clear cookie | E-03 | FR-03, AC-03 | T-15 | P0 | S | Token replay rejected | AC-03 replay test | Supertest |
| T-17 | CSRF Origin check | Require Origin on POST/PATCH; reject with `403 CSRF_REJECTED` | E-03 | SEC-03, ST-05/17 | T-15 | P0 | S | Missing Origin rejected | 403 response verified | ST-05, ST-17 |
| T-18 | Rate limits + body limit | In-memory limits, 16 KB JSON body, `429 RATE_LIMITED` | E-03 | SEC-05/07, ST-14…16 | T-11, T-17 | P0 | M | Abuse limits active | 6th login → 429; large body rejected | ST-14/15/16 |
| T-19 | Helmet, CORS, log redaction | Default security headers, client-origin CORS, redacted logs | E-03 | SEC-02, CC-10 | T-03, T-11 | P0 | M | Headers/log hygiene verified | Header inspection; no secrets in logs | ST-12 |

## E-04 — Public browsing API

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-20 | Search endpoint | `GET /api/trains` with validation and empty result | E-04 | FR-04/05/17, AC-04/21 | T-10, T-12, T-09 | P0 | M | Train search works | AC-04/21 pass | Supertest |
| T-21 | Train detail endpoint | `GET /api/trains/{trainNumber}` ordered stops | E-04 | FR-06, AC-05 | T-20 | P0 | S | Schedule returned | AC-05 pass | Supertest |
| T-22 | Availability endpoint | `GET .../availability` derived free/booked seats | E-04 | FR-07, AC-06 | T-20, T-08 | P0 | M | Numbered seat list derived | AC-06; no hold created | Supertest |
| T-23 | BDT fare formatter | Integer paisa → ৳ with two decimals | E-04 | FR-19, AC-23 | T-09 | P0 | S | Consistent fare display | Format unit test | Vitest |
| T-24 | Public API suite | Integration tests for T-20…T-23 | E-04 | AC-04…06, AC-21/23 | T-20…T-23 | P0 | M | Public paths verified | Suite green | Supertest |

## E-05 — Booking transaction & concurrency

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-25 | Booking service | Resolve seats, enforce 1–6, server-derived fare | E-05 | FR-08, AC-07 | T-10, T-12, T-09 | P0 | L | Domain rules enforced | BR-02/03/04/05 pass | Vitest |
| T-26 | Reference generator | `RTB-YYYYMMDD-XXXXXX`, unique index retry | E-05 | FR-15, AC-17 | T-08, T-09 | P0 | S | Unique human-readable ref | Format/uniqueness pass | Vitest |
| T-27 | Atomic transaction | Insert booking + reservations in one transaction; duplicate key → 409 | E-05 | FR-09, NFR-01, AC-08/09 | T-25, T-26, T-08, T-04 | P0 | L | No double-booking, no partial | Concurrency test passes | Vitest/Supertest |
| T-28 | Create booking endpoint | `POST /api/bookings` with auth, CSRF, rate limit | E-05 | FR-08, AC-07/08/16 | T-27, T-15, T-17, T-18 | P0 | M | Booking API live | Happy/conflict/unauth pass | Supertest |
| T-29 | Concurrency suite | Two users, same last seat; no partial booking | E-05 | AC-08/09, ST-06/13 | T-28 | P0 | M | RK-06 verified | One 201, one 409 | Supertest concurrency |

## E-06 — Personal booking management

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-30 | List own bookings | `GET /api/bookings` filtered by owner | E-06 | FR-10, AC-10/16 | T-28 | P0 | S | Own list only | Ownership test passes | Supertest |
| T-31 | Booking detail | `GET /api/bookings/{reference}` with 404 masking | E-06 | FR-11, AC-10 | T-30 | P0 | S | Detail guarded | Foreign ref → 404 | ST-02 |
| T-32 | Cancel booking | Transaction: status cancelled, delete reservations, repeat/past rules | E-06 | FR-12/18, AC-11/12/22 | T-31, T-09 | P0 | L | Atomic cancellation | AC-11/12/22 pass | Vitest + Supertest |
| T-33 | Management API suite | Ownership, repeat cancel, past departure | E-06 | AC-10…12, AC-22 | T-32 | P0 | M | RK-05 verified | Suite green | Supertest |

## E-07 — Frontend shell & user flows

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-34 | App shell | Next.js layout, Tailwind theme, header/footer, responsive nav | E-07 | UI plan §4/§8 | T-02 | P0 | M | Layout foundation | Visual review; RTL smoke | RTL |
| T-35 | API clients | Per-feature modules, error handling, 401 redirect with draft | E-07 | FR-13/20, AC-24 | T-15, T-11 | P0 | M | Consistent client behavior | 401 redirect test | RTL |
| T-36 | Home/search page | Search form, validation, empty state | E-07 | FR-04/17, AC-04/21 | T-20, T-34 | P0 | M | P-01 usable | AC-21 RTL tests | RTL |
| T-37 | Results + detail pages | Train cards, schedule timeline, BDT fares | E-07 | FR-05/06, AC-04/05 | T-36, T-21 | P0 | M | P-02/P-03 usable | J-01 RTL | RTL |
| T-38 | Seat selection page | Numbered list, 1–6 selection, BDT fare summary | E-07 | FR-07/08/19, AC-06/07/23 | T-22, T-37 | P0 | L | P-04 usable | Seat limit/conflict tests | RTL |
| T-39 | Login/register pages | Auth forms, selection preservation via sessionStorage | E-07 | FR-01/02/16, AC-20 | T-35, T-13, T-14 | P0 | L | Draft survives auth | AC-20 flow test | RTL |
| T-40 | Booking confirmation | Reference, journey, seats, informational fare | E-07 | FR-15, AC-17/23 | T-38, T-28 | P0 | M | P-07 usable | Confirmation test | RTL |
| T-41 | Dashboard/detail/cancel | My Bookings, booking detail, cancel confirmation dialog | E-07 | FR-10…12/18, AC-10…12/22 | T-30…T-33, T-35 | P0 | L | P-08/P-09 usable | Cancel/repeat/past tests | RTL |
| T-42 | RTL flow suite | Validation, empty, conflict, expiry, cancel flows | E-07 | AC-21/22/24 | T-36…T-41 | P0 | L | UI behavior verified | Suite green | RTL |

## E-08 — Verification & release readiness

| ID | Title | Description | Parent epic | Refs | Deps | Pri | Effort | Expected outcome | Completion criteria | Testing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-43 | Full backend suite | Vitest units + Supertest API complete | E-08 | NFR-06, AC-14 | T-24, T-29, T-33 | P0 | M | Backend verified | All backend AC covered | Vitest + Supertest |
| T-44 | Security verification | ST-01…ST-17 and CC-01…16 evidence | E-08 | CC-01…16, RK-01…11/14/18 | T-43, T-19, T-18 | P0 | L | Release blockers verified | Security checklist green | Supertest + RTL |
| T-45 | Date/timezone verification | Near-midnight Asia/Dhaka across service/API/UI | E-08 | AC-18, NFR-11 | T-09, T-44 | P0 | S | RK-14 verified | AC-18 passes | Vitest/RTL |
| T-46 | Final docs sync | Docs match code; stale references removed | E-08 | NFR-07, AC-15 | All | P0 | M | Same-change rule satisfied | Doc review passes | Doc checklist |
| T-47 | Backup/recovery dry run | `mongodump`/`mongorestore`; failed transaction rollback check | E-08 | SEC-06, CC-18 | T-04, T-27 | P1 | S | Recovery proven | Restore test passes | Manual + integration |
| T-48 | Release checklist | v1 only; no payment/admin endpoints; all AC pass | E-08 | AC-14, C-01/C-02 | T-44, T-46, T-47 | P0 | M | Release candidate ready | Endpoint inventory reviewed | Checklist |

---

## Notes

- No task in this final v1 backlog implements payment, admin/operator roles,
  inventory mutation, waitlists, notifications, password reset or other
  future-phase features. The owner-requested UI-only admin dashboard and
  role-assignment page are tracked separately in `admin-dashboard.md` (2026-12-04).
- No new infrastructure is introduced: in-memory rate limits, local MongoDB
  replica set, manual backups, no Redis/email/CSP service.
- Every task's verification uses Vitest, Supertest or React Testing Library.
- Approved by the owner on 2026-12-01 as **FINAL v1.0**; implementation began
  on 2026-12-05. Task IDs remain stable references.
