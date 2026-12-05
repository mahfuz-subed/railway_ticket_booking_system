# Security and Risk Analysis — Railway Ticket Booking System

> **Status: DRAFT for final approval — not final. Implementation in progress as of 2026-12-05.**
> **Revision 2026-12-05:** implementation has begun. ADR-009 supersedes ADR-003:
> Better Auth sessions replace the JWT/`tokenVersion` design described below.
> Auth, session-origin checks and Origin checks on the admin role endpoint are
> implemented; most other controls remain requirements to build.
> **Revision 2026-12-01:** ADR-005 revised — `express-validator` replaces Zod;
> native MongoDB driver replaces Mongoose.
> SEC-01…SEC-09 are accepted (SEC-02 with clarification). Accepted risks and
> future-phase controls remain recorded as accepted, not eliminated (§10).
> Derived from `PRD.md` v1.1 (FINAL), `user-flows.md` v0.3, `architecture.md`
> v1.0 (FINAL), `database-design.md` v1.0 (FINAL), `api-specification.md` v1.1
> (FINAL), `AGENTS.md` §5 and accepted ADR-003/004/005/006/007/008.
> Nothing described here is implemented. "Control" means a requirement that
> **must be built and verified**; wording in the past tense describes an
> approved decision, not working code.
> Approved controls, implementation requirements and future controls are
> clearly distinguished in §8.

**Version:** 0.4 (draft) · **Date:** 2026-12-01

---

## 1. Scope and security posture

### 1.1 In scope
Authentication, authorization, role permissions, API/input security, sensitive
data, payment verification (future only), booking concurrency, duplicate
requests, rate limiting, logging and recovery.

### 1.2 Out of scope for v1
Payment processing, admin/staff roles, inventory mutation APIs, webhook
receivers, password reset and email verification (BR-11, C-01, C-02, PRD §8).
These are assessed as **future risks** where they affect the current design.

### 1.3 Approved baseline (must be verified, not assumed)

| Control | Decision source | Status |
| --- | --- | --- |
| Passwords hashed with dedicated algorithm (`crypto.scrypt`) | ADR-003, BR-06 | Approved design |
| JWT in httpOnly cookie; no localStorage/Bearer | ADR-003, D-04 | Approved design |
| Server-side logout via `tokenVersion` increment | ADR-003, AC-03 | Approved design |
| `SameSite=Lax` + Origin/Referer check on state-changing requests | ADR-003, UD-11 | Approved design |
| CORS allowlist for client origin only | architecture §7.2 | Approved design |
| `express-validator` at request boundary; server derives fare/status/owner | ADR-005 revised, BR-05/BR-07 | Approved design |
| Unique seat-reservation index + transaction; duplicate → `409` | ADR-004, NFR-01 | Approved design |
| Ownership enforced server-side; foreign booking → `404` | BR-07, AS-03 | Approved design |
| Structured generic errors, no stack traces | FR-13, AC-13, API §2.3 | Approved design |
| Secrets only via environment; `.env.example` committed, `.env` not | `AGENTS.md` §3.8/§5 | Approved rule |
| Rate limiting on register/login/booking | architecture §8, SEC-05 | Approved intent; **values decided, not implemented** (§5.8) |
| Security headers (`helmet`) | ADR-003 dependency approval, SEC-02 clarification | Approved **dependency**; must verify it is actually configured and default headers are applied |

**Gap:** approval is not implementation. Every item above needs a verification
test before release (§9). Approved controls remain *requirements to build*;
the proposed values in §5.3/§5.8 are *implementation requirements pending
review*, not evidence of implementation. Future controls are listed in §5.5
and §8.3.

**SEC-02 clarification (accepted):** verify that `helmet` is actually
configured and that its default security headers are applied. React escaping
is **not** a replacement for backend input validation or safe output handling.
A custom CSP stays deferred for v1; this is an **accepted limitation**, not an
eliminated risk, and must be revisited before any public deployment.

---

## 2. Assets, actors and trust boundaries

### 2.1 Primary assets
- Passenger identities and credentials (`users.email`, `passwordHash`, `tokenVersion`).
- Session tokens (JWT in cookie).
- Booking records: reference, journey date, seats, fare snapshot, status.
- Seat reservation state (invariant: no seat sold twice for a train/date).
- Seeded inventory (`trains`, `seats`, `stations`) — integrity matters more than secrecy.
- Logs and request IDs (must not contain secrets or sensitive user data).

### 2.2 Actors
- **Guest (R-00):** untrusted; public read access only.
- **Passenger (R-01):** authenticated; owns their bookings only.
- **Developer/seeder (R-02):** trusted local operator; seed script only, no API role.
- **Future operator/admin:** not in v1; untrusted until roles and permissions are defined.
- **Future payment provider:** external, untrusted; no v1 surface.

### 2.3 Trust boundaries

```mermaid
flowchart TB
    subgraph Untrusted["Untrusted zone"]
        Browser["Browser / Guest or Passenger"]
        Attacker["Attacker: crafted requests, scripts, bots"]
    end
    subgraph Client["Semi-trusted: client/ (Next.js)"]
        UI["UI + API client modules"]
        Draft["sessionStorage draft (selection/form)"]
    end
    subgraph API["Trusted boundary: server/ (Express)"]
        MW["Validate → auth → ownership → rate limit → errors"]
        SVC["Services: business rules"]
    end
    subgraph Data["Trusted data zone"]
        DB[("MongoDB: users, bookings, reservations, inventory")]
        SEED["Developer seed script"]
    end
    FuturePay["FUTURE: payment provider / webhook"]

    Browser --> UI
    Attacker --> MW
    UI -- "HTTPS + cookie" --> MW
    Draft --> UI
    MW --> SVC
    SVC --> DB
    SEED --> DB
    FuturePay -. "NOT IN v1" .-> MW
```

**Boundary rule:** all untrusted input is validated at the API middleware, and
all authorization decisions are made on the server. The UI is never a security
control (architecture §2, NFR-02).

---

## 3. Threat model (STRIDE-oriented)

| ID | Threat | Category | Affected asset | Existing control (approved) | Residual concern | Mitigation required |
| --- | --- | --- | --- | --- | --- | --- |
| T-01 | Credential stuffing / brute-force login | Spoofing | Accounts | scrypt hashing, generic login error | No numeric rate-limit config yet | Configure and test limits (§8.1) |
| T-02 | Account enumeration via registration | Information disclosure | Emails | Login is generic | `409 EMAIL_TAKEN` confirms registration | Decide whether to soften response (flag SEC-01) |
| T-03 | Stolen session cookie via XSS | Spoofing | JWT | HttpOnly, no token in JS, SameSite | XSS in client still possible | Secure coding + no token access; CSP decision (flag SEC-02) |
| T-04 | Cross-site state change | Tampering | Bookings/cancel | SameSite=Lax + Origin/Referer check | Some clients omit Origin; strictness undecided | Define reject-on-missing-Origin behaviour (SEC-03) |
| T-05 | Horizontal privilege escalation / IDOR | Information disclosure | Bookings | Ownership check, `404` masking | Must be applied on detail and cancel | Automated AC-10/AC-16 tests |
| T-06 | Concurrent double-booking | Tampering | Seat inventory | Unique index + transaction | Requires replica set; must verify config | Verify index + transaction + 409 test (AC-08) |
| T-07 | Duplicate booking submissions | Tampering | Bookings | UI disable, seat uniqueness | No idempotency key in API spec | Decide on idempotency (SEC-04) |
| T-08 | NoSQL operator injection (`$gt`, `$ne`) | Tampering/Elevation | Queries | `express-validator`, typed native-driver repository | Must avoid spreading raw JSON into filters | Boundary validation + typed query construction |
| T-09 | Mass assignment (client sends `status`, `fare`, `ownerId`) | Elevation | Bookings | Unknown fields ignored; server derives | Must verify native-driver inserts use explicit fields | Explicit allow-list on create/update |
| T-10 | Past-dated or timezone-shifted booking | Tampering | Journey date | Asia/Dhaka policy, future-date check | Server clock/config must use Asia/Dhaka | AC-18 near-midnight test |
| T-11 | Stack trace / MongoDB error leakage | Information disclosure | Internal details | Structured error envelope | Must verify no raw errors returned | AC-13 negative tests |
| T-12 | Secrets in logs or repository | Information disclosure | JWT secret, hashes, DB URI | `.env.example`, NFR-09 redaction | Log statements not yet written | Log scan test + secret scanning |
| T-13 | Inventory tampering via API | Tampering | Trains/seats/fares | No inventory-mutation endpoints | Future admin phase changes this | New ADR + PRD amendment before Phase 4 |
| T-14 | CORS misconfiguration / HTTP cookie in deployment | Spoofing | Sessions | Allowlist, `Secure` in production | Local demo may use HTTP | Deployment checklist (CC-09) |
| T-15 | Payment callback forgery / replay | Spoofing/Tampering | Future payments | None — no v1 surface | Future Phase 3 risk only | Provider signature + idempotency before Phase 3 (§6.5) |
| T-16 | Denial of service via huge payload / query abuse | DoS | API availability | `express-validator` max 6 seats | No body-size or global query limits specified | Set request size limit and limits (SEC-05) |
| T-17 | Lost bookings / failed transaction recovery | Repudiation / availability | Bookings/reservations | Transactions | No backup/restore plan in docs | Define local backup/restore (SEC-06) |
| T-18 | Dependency vulnerability | Tampering | Build/runtime | Exact version pinning policy | No audit yet | Audit before install and periodically |

---

## 4. Permission matrix

Legend: ✅ allowed · ❌ denied · ⛔ not applicable / no such surface · ⚠ future, undecided.

| Resource / action | Guest (R-00) | Passenger (R-01) | Developer/seeder (R-02) | Future operator | Future admin |
| --- | --- | --- | --- | --- | --- |
| Register account | ✅ | ⛔ | ⛔ | ⛔ | ⛔ |
| Login / logout | ✅ login | ✅ own session | ⛔ | ⚠ | ⚠ |
| Search trains (API-T01) | ✅ | ✅ | ⛔ | ⛔ | ⛔ |
| Train detail/schedule (API-T02) | ✅ | ✅ | ⛔ | ⛔ | ⛔ |
| Seat availability (API-S01) | ✅ | ✅ | ⛔ | ⛔ | ⛔ |
| Create booking (API-B01) | ❌ | ✅ (1–6 seats) | ⛔ | ⛔ | ⛔ |
| List own bookings (API-B02) | ❌ | ✅ (own only) | ⛔ | ⚠ | ⚠ |
| View own booking (API-B03) | ❌ | ✅ (owner check) | ⛔ | ⚠ | ⚠ |
| Cancel own booking (API-B04) | ❌ | ✅ (owner, before departure) | ⛔ | ⛔ | ⚠ |
| View another passenger's booking | ❌ | ❌ (`404`) | ⛔ | ⚠ | ⚠ |
| Read inventory via API | ✅ public train data | ✅ public train data | ⛔ | ⛔ | ⛔ |
| Mutate inventory via API | ❌ | ❌ | ⛔ (seed script only) | ⚠ Phase 4 | ⚠ Phase 4 |
| Seed inventory (local script) | ⛔ | ⛔ | ✅ trusted local | ⛔ | ⚠ future |
| Payment verification | ⛔ | ⛔ | ⛔ | ⛔ | ⚠ Phase 3 |

**Notes**
- Passenger permissions are row-scoped by `ownerId` on every request (BR-07).
- Guest read access is intentionally public (D-01/BR-13), so no personal data
  is returned on public endpoints.
- Future operator/admin permissions are **undefined** (AMB-04, UI-05); the
  matrix records them as undecided, not approved.

---

## 5. Focused assessments

### 5.1 Authentication and authorization
- Authentication is cookie-based JWT, httpOnly, `SameSite=Lax`, `Secure` in
  production, `Max-Age=3600` (ADR-003, AS-06). No token is stored in JS.
- Logout increments `tokenVersion`; the auth middleware must compare the JWT
  claim to the stored value on **every** protected request. Clearing the cookie
  alone is insufficient (AC-03).
- Auth and authorization are separate: middleware validates identity; services
  enforce ownership and business rules (BR-07).
- Coarse revocation is accepted: logout invalidates all of that user's sessions.
  This is a trade-off, not a defect.
- **Required verification:** a reused token after logout is rejected; expired
  and malformed tokens return distinct `401` codes; no protected route can be
  reached without a cookie (AC-03, AC-16).

### 5.2 Role permissions
- v1 has exactly one authenticated role. There is no admin or staff bypass,
  no role claim in the JWT, and no "isAdmin" flag to trust.
- The developer/seeder operates a local script, not an API role. The seed
  script must not be exposed over HTTP.
- Future operator/admin roles must introduce explicit permission definitions
  before any route exists; do not implement role checks by convention.

### 5.3 API and input security
- `express-validator` validates body, query and params at the boundary; unknown
  fields are **ignored**, not trusted (API §2.1, §6, ADR-005 revised).
- Native-driver inserts/updates must use explicit field allow-lists so a client
  cannot set `status`, `fareBdtMinor`, `ownerId`, `reference` or reservation
  documents (T-09, BR-05/BR-15).
- Query construction must use typed native-driver filters only — never pass
  user objects directly as filters (T-08, `AGENTS.md` §5).
- Request size limits and global rate-limit numbers are not yet specified
  (SEC-05).
- Every error must use the documented envelope with no stack/Mongo details
  (AC-13).
- **Accepted implementation requirements (SEC-03/05/07):** require an Origin
  header on POST/PATCH and reject missing or non-allowlisted Origin with
  `403 CSRF_REJECTED`; JSON body limit 16 KB; rate limits per §5.8;
  `429 RATE_LIMITED` per `api-specification.md` v1.1. These are requirements to
  build and verify, not implemented controls.
- **SEC-02 clarification (accepted):** verify `helmet` configuration and default
  headers; never treat React escaping as a substitute for backend validation
  or safe output handling; custom CSP deferred as an accepted limitation.

### 5.4 Sensitive data protection
- `passwordHash` never returned or logged; API responses expose email only on
  register/login (database design §4.1, API §3).
- JWT secret, MongoDB URI and any future provider keys come from environment
  only; commit `.env.example` with names and no values.
- Logging must redact cookies, authorization headers, passwords, tokens and
  full request bodies on auth/booking routes (NFR-09).
- Internal ObjectIds are not serialized (AS-01/AS-04); booking references are
  public to the owner only.
- No payment card or financial data exists in v1 (BR-11).

### 5.5 Payment verification — FUTURE ONLY
No payment endpoint, field, status or collection exists in v1 (BR-11, C-02,
DD-05, API §9). The candidate `POST /api/payments/verify` is a placeholder and
**must not be implemented** without a PRD amendment and a new ADR.

Security controls that will be mandatory **before Phase 3 release**:
1. Verify provider signature on every callback/webhook; reject on failure.
2. Replay protection via provider reference + idempotency key; duplicate
   callbacks must not double-charge or double-record.
3. Verify amount and currency against the booking's server-side fare snapshot.
4. One authoritative source of truth for payment status (payment document vs
   denormalized booking status) — resolve DD-05 first.
5. BR-10 must be amended for payment-aware statuses; never infer payment
   success from a client-side claim.
6. Cancellation/refund ordering must be defined before releasing refunds.
7. Provider errors must never be surfaced verbatim to users (API error format).
8. Webhook endpoint must be rate-limited and authenticated like any external
   ingress.

**Current v1 risk:** none from payment verification itself; the risk is
*scope creep* — implementing a payment endpoint before approval (T-15).

### 5.6 Double booking and concurrency
- Accepted design: unique index `(trainId, journeyDate, seatId)` **and** a
  MongoDB transaction inserting booking + all reservations atomically
  (ADR-004, database design §8).
- Duplicate key → transaction abort → `409 SEAT_CONFLICT`; no partial booking.
- Cancellation deletes reservations in a transaction and marks booking
  `cancelled` (AC-11).
- Local MongoDB must run as a single-node replica set; without it transactions
  fail or are unavailable. This is an operational prerequisite, not optional.
- Availability is derived and can be stale; the `409` path is the correct
  handling, not a bug (DD-04).

### 5.7 Duplicate requests
- `POST /api/auth/register`: unique email index prevents duplicate accounts
  (`409 EMAIL_TAKEN`).
- `POST /api/bookings`: unique reservation index prevents the same seat being
  reserved twice, but two rapid submissions for **different** seats can create
  two bookings. The UI's disabled button is not a server-side guarantee.
- `PATCH /api/bookings/{reference}/cancel`: repeated cancellation is rejected
  gracefully with no state change (AC-22).
- **Decision (SEC-04 approved 2026-12-01):** no `Idempotency-Key` in v1. The UI
  disabled button (UI-S04) plus seat uniqueness are the accepted controls;
  duplicate bookings for *different* seats are an **accepted operational risk**
  for the local demo (no money changes hands, and the user can cancel).
- Full idempotency belongs to Phase 3 with payments and would require an API
  contract amendment, database design amendment and a new ADR.

### 5.8 Rate limiting
**Accepted implementation requirement (SEC-05/07):** use the already-approved
`express-rate-limit` with an in-memory store — no Redis or other
infrastructure. Nothing below is implemented yet.

| Scope | Limit | Key |
| --- | --- | --- |
| `POST /api/auth/register` | 5 attempts / 15 minutes | IP |
| `POST /api/auth/login` | 5 attempts / 15 minutes | IP |
| `POST /api/bookings` | 10 requests / hour | authenticated user + IP |
| Global API fallback | 100 requests / 15 minutes | IP |
| JSON body size | 16 KB | request |

- Rejected requests return structured `429 RATE_LIMITED` (API v1.1), with an
  optional `Retry-After` header.
- These are local-demo values, not production SLAs (C-04, D-07).
- They must be implemented and tested (ST-15, ST-16); they are **not**
  implemented today.

### 5.9 Logging and recovery
- Minimal observability is expected: log unexpected errors server-side with
  correlation `requestId`, never passwords/tokens/user data (NFR-09).
- No audit log for bookings/cancellations is required in v1; `createdAt`,
  `updatedAt`, `cancelledAt` provide basic record history.
- **Accepted decision (SEC-06):** document a **manual** `mongodump` before
  seeding and `mongorestore` to recover, in `docs/getting-started.md`. No
  scheduled backup service or other infrastructure in v1.
- Recovery behaviour after a failed transaction must be: no booking, no
  reservations, generic `500`, details logged only.

---

## 6. Risk register

**Scale:** Likelihood/Impact = Low/Medium/High. Risk = Low/Medium/High/Critical.
"Blocker" = must be in place and verified before any release beyond local
demo; local demo still needs the correctness controls (RK-05, RK-06, RK-08).

| ID | Risk | L | I | Risk | Primary control / mitigation | Blocker |
| --- | --- | --- | --- | --- | --- | --- |
| RK-01 | Brute-force / credential stuffing | M | H | High | Implement §5.8 limits (5/15min/IP on login/register) and test ST-15 | Yes |
| RK-02 | Account enumeration via `EMAIL_TAKEN` | L | M | Medium | **Accepted risk (SEC-01):** keep `409`; no email service in v1 | No |
| RK-03 | Session cookie theft / XSS | L | H | High | HttpOnly cookie, no token in JS, Secure in prod, React escaping + helmet defaults (CSP deferred, SEC-02) | Yes |
| RK-04 | CSRF on booking/cancel | M | H | High | SameSite=Lax + **Origin required (SEC-03)** on POST/PATCH; `403 CSRF_REJECTED` | Yes |
| RK-05 | IDOR on booking detail/cancel | M | H | High | `ownerId` filter server-side; `404` masking; AC-10 tests | Yes |
| RK-06 | Concurrent double-booking | M | H | High | Unique index + transaction + replica set; AC-08 test | Yes |
| RK-07 | Duplicate booking submission (different seats) | M | M | Medium | **Accepted risk (SEC-04):** UI disable + seat uniqueness; idempotency deferred to Phase 3 | No |
| RK-08 | NoSQL injection / mass assignment | M | H | High | `express-validator` + explicit field allow-lists + typed native-driver queries | Yes |
| RK-09 | Validation bypass / malformed data | M | M | Medium | Boundary validation + service-level BR checks | Yes |
| RK-10 | Stack trace / DB error leakage | L | M | Medium | Structured errors, AC-13 negative tests | Yes |
| RK-11 | Secrets in logs or repo | M | H | High | `.env.example`, log redaction, secret scan | Yes |
| RK-12 | CORS misuse / insecure cookie in deployment | L | H | High | Origin allowlist, `Secure`, HTTPS deployment checklist | Yes if deployed |
| RK-13 | Payment callback forgery / replay | L | H | High (future) | Signature verification + idempotency before Phase 3 | No in v1 |
| RK-14 | Past-dated / timezone-shifted booking | M | M | Medium | Asia/Dhaka clock, future check, AC-18 test | Yes |
| RK-15 | Stale availability confusing users | H | L | Medium | `409` + refresh; documented expectation | No |
| RK-16 | Loss of bookings on DB failure | L | H | High | **Manual dump/restore (SEC-06)** in getting-started.md; verify rollback | Recommended |
| RK-17 | Vulnerable dependency | L | M | Medium | Pin exact versions, audit before install | Yes |
| RK-18 | Huge payload / request flood | L | M | Medium | **Decided (SEC-05):** 16 KB body limit + global 100/15min/IP | Yes |
| RK-19 | Booking reference enumeration | L | M | Medium | Random 6-char suffix, unique index, passenger-only lookup, `404` | No |
| RK-20 | Future operator/admin privilege escalation | L | H | High (future) | Define roles/permissions before adding any route | No in v1 |

---

## 7. Mitigation strategy (prioritised)

1. **Correctness first (P0):** verify RK-05, RK-06, RK-08, RK-09 with automated
   tests before any user-facing release.
2. **Identity and session (P0):** implement and test RK-01, RK-03, RK-04, RK-10,
   RK-11 per ADR-003.
3. **Operational safety (P0/P1):** configure rate limits, request size limits,
   CORS/HTTPS checklist and a local backup/restore procedure.
4. **Decisions that change the contract (P1):** SEC-01 (enumeration), SEC-04
   (idempotency), SEC-05 (limits), SEC-07 (`429` code) — each needs an API
   specification amendment and approval.
5. **Future phases:** resolve DD-05 and add the Phase 3 payment controls in §5.5
   before any payment endpoint exists; define roles before Phase 4 admin UI.

---

## 8. Critical controls required before release

### 8.1 Must exist and be verified (approved, not yet built)

| ID | Control | Verification |
| --- | --- | --- |
| CC-01 | Auth middleware on every private route; no route relies on the client | Unauthenticated calls to API-B01…B04 return `401` (AC-16) |
| CC-02 | Ownership filter on detail/cancel; foreign reference returns `404` | AC-10, AC-16 |
| CC-03 | HttpOnly, SameSite=Lax, Path=/api, bounded expiry, `Secure` in production | Cookie inspection + AC-03 |
| CC-04 | Logout increments `tokenVersion`; old token rejected | AC-03 replay test |
| CC-05 | Origin/Referer check on all POST/PATCH | CSRF negative test |
| CC-06 | `express-validator` on body/query/params; no mass assignment | AC-13 + crafted `status`/`fare`/`ownerId` payload test |
| CC-07 | Typed native-driver queries; no raw user object as filter | NoSQL-operator payload test |
| CC-08 | Unique reservation index **and** transaction; replica set enabled | AC-08 concurrency test; index introspection |
| CC-09 | Structured errors only; no stack/Mongo/error leakage | AC-13 |
| CC-10 | Secrets from env only; `.env.example` committed; logs redacted | Repo scan + log scan |
| CC-11 | Asia/Dhaka clock for future-departure and cancellation checks | AC-18 near-midnight test |
| CC-12 | Exact dependency versions pinned and audited | Manifest review |

### 8.2 Accepted decisions — implementation requirements

These are **accepted requirements, not implemented controls**. They must be
built and verified (§9).

| ID | Decision | Status / classification |
| --- | --- | --- |
| CC-13 | Rate limits per §5.8 | **Accepted (SEC-05).** Implementation requirement; no PRD change. |
| CC-14 | **No** `Idempotency-Key` in v1 | **Accepted risk (SEC-04).** No amendment now; Phase 3 would need API + DB + ADR. |
| CC-15 | JSON body limit 16 KB | **Accepted (SEC-05).** Implementation requirement. |
| CC-16 | Add `429 RATE_LIMITED` error code | **Accepted (SEC-07).** API contract amendment applied to spec + OpenAPI v1.1. |
| CC-17 | HTTPS + CORS allowlist + `Secure` cookie beyond localhost | Deployment-time requirement; no new infrastructure. |
| CC-18 | Manual `mongodump` / `mongorestore` | **Accepted (SEC-06).** Documentation in `getting-started.md`. |

### 8.3 Future-phase controls (not v1 blockers)
CC-19: all Phase 3 payment verification controls in §5.5.
CC-20: explicit role/permission definitions before Phase 4 operator/admin UI.

---

## 9. Security test checklist

| ID | Test | Expected |
| --- | --- | --- |
| ST-01 | Guest calls each booking endpoint | `401`, no booking data |
| ST-02 | Passenger views/cancels another's reference | `404`, no state change |
| ST-03 | Token replay after logout | `401 AUTH_REVOKED` |
| ST-04 | Expired / malformed token | `401 AUTH_EXPIRED` / `AUTH_INVALID` |
| ST-05 | State-changing request with foreign/missing Origin | `403 CSRF_REJECTED` per decided behaviour |
| ST-06 | Two concurrent bookings of the same seat | One `201`, one `409`, one reservation |
| ST-07 | Repeat cancellation | `409 BOOKING_ALREADY_CANCELLED`, seats unchanged |
| ST-08 | `{"status":"cancelled","fareBdtMinor":1}` on create | Ignored; server-derived values used |
| ST-09 | `{"date":{"$ne":null}}` / operator object | `422`, no query injection |
| ST-10 | Past journey date / near-midnight boundary | `422` or unchanged Asia/Dhaka date |
| ST-11 | Malformed JSON / oversized body | `400` / limit response, no stack |
| ST-12 | Log inspection after auth + booking flows | No password, token, hash or full body logged |
| ST-13 | Rapid duplicate booking submission | Same-seat: one `201`, one `409`; different-seat: two bookings (accepted risk CC-14) |
| ST-14 | Rate-limit threshold exceeded | Structured `429 RATE_LIMITED` per CC-16 |
| ST-15 | Login attempted 6 times in 15 minutes from one IP | 6th request rejected with `429` |
| ST-16 | JSON body larger than 16 KB | Rejected by size limit without stack trace |
| ST-17 | POST/PATCH without Origin header | `403 CSRF_REJECTED` (SEC-03) |

---

## 10. Decision status (owner, 2026-12-01)

| ID | Status | Decision / clarification | Consistency check | Amendment |
| --- | --- | --- | --- | --- |
| SEC-01 | **Accepted risk** | Keep `409 EMAIL_TAKEN`; no email service. Risk is reduced to accepted, not eliminated. | AC-02/API-A01 already specify `409`; login stays generic | None |
| SEC-02 | **Accepted with clarification** | Verify `helmet` is configured and default headers applied. React escaping is **not** a replacement for backend input validation or safe output handling. Custom CSP deferred as an **accepted limitation**; revisit before public deployment. | ADR-003 approves httpOnly cookie and `helmet`; no PRD CSP requirement | None; future hardening only |
| SEC-03 | **Accepted** | Require Origin on POST/PATCH; reject with `403 CSRF_REJECTED` | Uses existing ADR-003/API error code | API wording clarification (applied) |
| SEC-04 | **Accepted risk** | UI-disabled button + DB seat uniqueness; no server idempotency in v1; risk accepted, not eliminated | ADR-004 guarantees same-seat safety; UI plan disables button | None now; Phase 3 would need API + DB + ADR |
| SEC-05 | **Accepted** | Values in §5.8; 16 KB body limit; in-memory only | Architecture §8/ADR-003 already require rate limiting | API/ADR values applied |
| SEC-06 | **Accepted** | Manual `mongodump`/`mongorestore` | C-04 local demo scale; no production backup requirement | Docs-only in `getting-started.md` |
| SEC-07 | **Accepted** | `429 RATE_LIMITED` with optional `Retry-After` | Extends existing error envelope | API contract amendment applied |
| SEC-08 | **Accepted — future requirement** | No v1 payment surface; Phase 3 controls in §5.5 mandatory before any payment endpoint | BR-11, C-02, DD-05, API §9 exclude v1 payments | Phase 3: PRD + ADR + API |
| SEC-09 | **Accepted — future requirement** | Placeholders only; no role claims in v1 JWT | C-01, AMB-04, UI-05; matrix marks undecided | Phase 4: PRD + ADR + API |

**Accepted items:** SEC-01…SEC-09 (SEC-02 with clarification). There are no
pending SEC decisions in this document. Accepted risks are recorded as
**accepted, not eliminated**: SEC-01 (email enumeration), SEC-02 (custom CSP
deferred), SEC-04 (duplicate different-seat bookings). Future-phase
requirements: SEC-08 (payments, Phase 3) and SEC-09 (roles, Phase 4). UD-07
remains open in other documents but does not affect these controls.

## 11. Approval

Not final. All SEC-01…SEC-09 decisions are accepted and recorded in §10;
SEC-02 includes the owner's clarification. The document is ready for final
approval. No code has been written; every control listed as a requirement still
needs implementation and verification (§9). Accepted risks remain documented as
accepted, not eliminated. Payment verification and operator/admin permissions
remain future-phase requirements only. Do not mark FINAL until finalization is
explicitly approved.
