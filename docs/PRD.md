# PRD — Railway Ticket Booking System

> **Status: FINAL — approved 2026-11-30, amended 2026-11-30 (v1.1).**
> **Revision 2026-12-01:** UD-08 reflects the ADR-005 revision (native MongoDB
> driver + `express-validator`); no product requirement changed.
> **Revision 2026-12-04:** ADR-009 adds the `operator` and `admin` role values to
> the role model. New accounts remain passengers; signup/signin behaviour and
> permissions for the new roles are handled in later operations.
> This document is governed by `../AGENTS.md`; where they conflict, `AGENTS.md` wins
> until formally amended. The timezone conflict flagged in earlier drafts was
> resolved by amending `AGENTS.md` §3.6 (see §9, D-08). Version 1.1 incorporates
> the owner decisions recorded in §9.1; unresolved items remain in §10 and in
> `project-scope.md` §7.

**Version:** 1.1 (final) · **Approved:** 2026-11-30 · **Amended:** 2026-11-30 · **Scope:** v1

---

## 1. Problem and product goals

### 1.1 Problem statement
Passengers currently have to book railway tickets through a manual counter or
agent. That is slow, constrained by opening hours and physical queues, and
gives no convenient way to check which seats are available before committing.
The product removes the counter from the critical path: a person can find a
train, see available seats and fares, and reserve a seat from a browser at any
time, then manage their own bookings without contacting anyone.

### 1.2 Product goals
| ID | Goal |
| --- | --- |
| G-01 | Let anyone find a train between two stations on a chosen date without contacting anyone or creating an account. |
| G-02 | Give a trustworthy view of seat availability and fares before booking. |
| G-03 | Let a registered passenger reserve one or more seats and immediately know the outcome, never silently double-booked. |
| G-04 | Let a registered passenger review and cancel their own bookings before departure. |
| G-05 | Demonstrate a well-structured, documented, tested full-stack system suitable for a portfolio/course project. |

### 1.3 Success criteria (for a local demo, not a live service)
- A visitor can browse trains and availability without registering.
- A new user can go from registration to a confirmed booking with a booking reference, without developer intervention.
- Two concurrent attempts to reserve the same seat produce exactly one booking and one clear conflict response.
- Every functional requirement below has an automated test covering its main path.

---

## 2. User roles

| ID | Role | Description | Permissions |
| --- | --- | --- | --- |
| R-00 | Guest (unauthenticated visitor) | A person exploring travel options. | Search trains, view train details, schedules, fares, and seat availability. **No** booking or personal-booking access. |
| R-01 | Passenger (registered) | The default authenticated role. A person booking travel for themselves. | Everything a Guest can do, plus: create bookings, view and cancel **their own** bookings. |
| R-02 | Developer / seeder (non-interactive) | Not a UI role. Maintains static seed data and runs the app. | Creates train/route/seat inventory via a seed script; no API endpoints exposed for this role. |
| R-03 | Operator (reserved) | Staff role in the role model (ADR-009). Not created at signup. | Permissions to be specified before implementation. No UI or API in the signup/signin feature. |
| R-04 | Administrator (reserved) | Staff role in the role model (ADR-009). Not created at signup; intended for a future dashboard that changes roles. | Permissions and promotion workflow to be specified before implementation. No UI or API in the signup/signin feature. |

**Note:** New accounts are always `passenger` (ADR-009). `operator` and `admin`
exist only as role values for future work; their screens, endpoints and
permissions are not part of FR-01/FR-02 and are not granted at signup. The
guest/passenger boundary is still defined by BR-13.

---

## 3. Functional requirements

Every requirement has a unique ID. Priority: **P0** = required for v1,
**P1** = desirable but deferrable with approval.

| ID | Priority | Requirement |
| --- | --- | --- |
| FR-01 | P0 | A user can register with a unique email address and a password of at least 8 characters. |
| FR-02 | P0 | A registered user can log in and receive a JWT delivered in an HTTP-only cookie (see D-04). |
| FR-03 | P0 | A logged-in user can log out; logout invalidates the token server-side so it cannot be reused (see D-04). |
| FR-04 | P0 | **Guest-accessible.** A user can search for trains by origin station, destination station, and journey date. |
| FR-05 | P0 | **Guest-accessible.** Search results show, at minimum: train identity, origin, destination, departure and arrival times, duration, and the available fare per class. |
| FR-06 | P0 | **Guest-accessible.** A user can view the ordered stops of a train and the departure/arrival time at each stop. |
| FR-07 | P0 | **Guest-accessible.** A user can view available seats for a train, date, and class. |
| FR-08 | P0 | **Requires authentication.** A passenger can select 1–6 available seats and create a booking, with the server deriving the fare. |
| FR-09 | P0 | A booking creation request is atomic: either all selected seats are reserved or none are. |
| FR-10 | P0 | **Requires authentication.** A passenger can list their own bookings with status and key journey details. |
| FR-11 | P0 | **Requires authentication.** A passenger can view the full details of one of their own bookings. |
| FR-12 | P0 | **Requires authentication.** A passenger can cancel an entire booking before departure; cancellation releases all its seats. |
| FR-13 | P0 | A user receives clear, structured errors for validation failures and seat conflicts (see BR-09). |
| FR-14 | P0 | Train, stop, seat, and fare data is created by a developer-run seed script; no user-facing endpoint mutates inventory. |
| FR-15 | P0 | **Every booking receives a unique, human-readable booking reference**, visible to its owner (format: UD-06). |
| FR-16 | P0 | **Decision-added (AMB-05).** A guest's selected train, journey date, class, and seats are preserved when they log in or register, and the booking flow resumes with that selection. |
| FR-17 | P0 | **Decision-added (AMB-06/AMB-07).** Search provides helpful validation messages for invalid input (including origin = destination and past/unsupported dates) and a helpful empty-results state when no train matches. |
| FR-18 | P0 | **Decision-added (AMB-08).** A repeated cancellation request is rejected gracefully with a clear message; the booking stays cancelled and its seats remain available. |
| FR-19 | P0 | **Decision-added (AMB-11).** All displayed fares are shown in BDT (৳). Fares remain informational only (BR-11). |
| FR-20 | P0 | **Decision-added (AMB-12).** If authentication expires during booking creation, the user is redirected to login with a clear message and recoverable booking form data is preserved for resumption. |

---

## 4. Non-functional requirements

Targets are appropriate to a local portfolio demo; no production SLA is
implied and no hard numerical guarantees are made.

| ID | Requirement |
| --- | --- |
| NFR-01 | **Correctness.** The system must never produce two confirmed bookings for the same seat on the same train and date. Protection is enforced at the **database level** (not only in application code); the exact MongoDB mechanism is decided by ADR before implementation (see D-06 / UD-02). |
| NFR-02 | **Security.** Passwords are hashed with a vetted algorithm; JWTs are delivered via HTTP-only cookies and validated on every protected request; server-side logout invalidation is mandatory; authorization is enforced server-side; all input is validated at the boundary. Production cookie settings and CSRF protection are addressed per D-04 and UD-01/UD-11. Full expectations are in `AGENTS.md` §5. |
| NFR-03 | **Responsiveness.** The local demo should feel responsive for searching, browsing availability, booking, and cancelling with the seeded dataset. No specific latency numbers, throughput, or load targets are committed in v1. |
| NFR-04 | **Usability.** The app works in current desktop and mobile browsers with a responsive layout; booking status and errors are legible without developer tools. |
| NFR-05 | **Accessibility (basic).** Interactive elements are keyboard reachable and labelled; form errors are associated with their fields. Full WCAG conformance is not a v1 goal. |
| NFR-06 | **Testability.** Unit tests for business rules, Supertest API tests against the Express app, and React Testing Library tests for booking flows, using the tools in `AGENTS.md` §6. |
| NFR-07 | **Documentation.** Any change to an API contract, data model, security behaviour, or user flow updates the corresponding document in the same change. |
| NFR-08 | **Maintainability.** TypeScript strict mode on both packages; business logic isolated in services; no speculative abstractions or unapproved dependencies (`AGENTS.md` §3, §7). |
| NFR-09 | **Observability (minimal).** Unexpected errors are logged server-side with enough context to debug, without logging passwords, tokens, or other user secrets. |
| NFR-10 | **Determinism.** Seeded data is reproducible; tests do not depend on wall-clock time, external APIs, or execution order. Tests fix the timezone to Asia/Dhaka where schedule logic is involved. |
| NFR-11 | **Date consistency.** Journey dates and schedule times are interpreted and displayed in Asia/Dhaka regardless of server or browser timezone; see §6.3 and D-08. |

---

## 5. Business rules

| ID | Rule |
| --- | --- |
| BR-01 | A seat is reserved for the **entire train and journey date**. Once booked, it is unavailable for every origin–destination segment on that train/date, including non-overlapping segments. This is a deliberate simplicity-over-capacity trade-off. |
| BR-02 | A booking contains 1–6 seats. Requests outside this range are rejected. |
| BR-03 | All selected seats must exist, belong to the requested class, and be free on that train/date. |
| BR-04 | A booking may only be created for a journey whose departure is in the future. |
| BR-05 | The fare is fixed per train and class in seeded data; the server derives it from the train/class, never from client input. |
| BR-06 | Email addresses are unique across accounts. Passwords must be at least 8 characters (D-05). |
| BR-07 | A passenger can only read or cancel bookings they own. Ownership is checked on the server for every request. |
| BR-08 | **All-or-nothing cancellation.** Cancellation applies to the entire booking, never to individual seats. It is allowed only before departure and releases all seats in one atomic operation (D-02). |
| BR-09 | A seat conflict returns a structured `409` response with no partial booking; the client refreshes availability. |
| BR-10 | A booking has one status field: `unpaid` (at creation), `paid` (after a validated payment) or `cancelled`. There is no separate payment status. Other statuses (waitlist, refunded, no-show) are out of scope. Amended 2026-12-07. |
| BR-11 | No money is collected, calculated at checkout, refunded, or recorded. Displayed fares are informational. |
| BR-12 | Train/stop/seat inventory is read-only through the API; it changes only via the seed process. |
| BR-13 | **Access boundary.** Read-only train information (search, details, schedules, fares, availability) is public to Guests. Creating, listing, viewing, and cancelling bookings require an authenticated Passenger and are subject to BR-07. |
| BR-14 | **Authentication transport.** JWT is delivered in an HTTP-only cookie. Logout must invalidate the token server-side; clearing the browser cookie alone is insufficient. In production the cookie uses `Secure`, `SameSite`, an explicit path, and a bounded lifetime (details: UD-01). |
| BR-15 | **Booking reference.** Every booking is assigned exactly one unique, human-readable reference at creation, independent of the internal database ID (format: UD-06). |
| BR-16 | **Schedule timezone.** Journey dates and train schedule times are expressed in Asia/Dhaka, independent of server or browser timezone (§6.3, D-08). |
| BR-17 | **Fare currency.** Every displayed fare uses BDT (৳); no other currency is inferred or converted (FR-19). |
| BR-18 | **Selection preservation.** An unauthenticated user's selected train, journey date, class, and seats survive login/registration and are restored into the booking flow (FR-16). |
| BR-19 | **Repeated cancellation.** Cancelling an already-`cancelled` booking is rejected gracefully with a clear message; no state or seat availability changes occur (FR-18). |
| BR-20 | **Expired authentication during booking.** If the token expires during booking creation, the client redirects to login with a clear message and retains recoverable booking form data; no booking is created from the expired session (FR-20). |

---

## 6. Constraints and assumptions

### 6.1 Constraints
| ID | Constraint |
| --- | --- |
| C-01 | New accounts are passengers only. `operator` and `admin` are role values in the model (ADR-009). A UI-only `/dashboard` and role-assignment page are added by `admin-dashboard.md` (2026-12-04); inventory-management UI, admin APIs and protection remain out of scope. Guests have read-only access elsewhere. Server-checked dashboard guards and role-filtered sidebar links are implemented in `role-based-dashboard.md` (ADR-012); real operator tools remain out of scope. |
| C-02 | No payments, refunds, or financial records. |
| C-03 | Inventory comes from a developer-maintained seed script. A create-only operator train API is proposed in `train-creation-api.md` (ADR-013); seeded records remain read-only to the app. |
| C-04 | Local demo scale: a few dozen seeded trains, low concurrency, no deployment SLA or numeric performance commitment. |
| C-05 | Technology, repository layout, and tooling are fixed by `AGENTS.md` (Next.js + Tailwind client; Node/Express/TypeScript server; MongoDB; REST + Better Auth session cookie per ADR-009; Vitest/Supertest/RTL), except where a documented amendment is approved. |
| C-06 | Scope changes and architectural decisions require written approval before implementation. |
| C-07 | Authentication uses Better Auth sessions in an HTTP-only cookie; role is derived from the server session (ADR-009). |
| C-08 | Railway schedule timezone is Asia/Dhaka (D-08). |

### 6.2 Assumptions
A-03, A-06 and A-07 were resolved earlier and moved to §9; A-01, A-02, A-04,
A-05 and A-08 were confirmed by the owner on 2026-11-30. All IDs are retained
for traceability.

| ID | Assumption | Status |
| --- | --- | --- |
| A-01 | Journeys are one-way; a booking covers a single train on a single date. Return trips are out of scope. | **Confirmed 2026-11-30** |
| A-02 | A passenger books only for themselves (no co-passenger names). | **Confirmed 2026-11-30** |
| A-03 | ~~No guest browsing; all features require an account.~~ | **Resolved → D-01** (guests may browse read-only data) |
| A-04 | Two seat classes are seeded: AC and Non-AC, each with numbered seats. | **Confirmed 2026-11-30** |
| A-05 | Station names/codes come from seed data; there is no live station directory. | **Confirmed 2026-11-30** |
| A-06 | ~~Password minimum length is 8 characters (pending decision).~~ | **Resolved → D-05** |
| A-07 | ~~UTC on the wire; demo does not model train local time zones.~~ | **Resolved/superseded → D-08** |
| A-08 | "Departure" for the cancellation cutoff means the departure time at the passenger's selected origin stop. | **Confirmed 2026-11-30** |

### 6.3 Time handling policy (D-08)
The following is the agreed policy; the exact wire representation and library
were resolved by ADR-006 (accepted 2026-11-30).

1. All railway schedule dates and times are interpreted in **Asia/Dhaka (UTC+06:00)**, regardless of the server's or browser's timezone.
2. A **journey date is a calendar date** (e.g. `2026-12-10`) in Asia/Dhaka. It is stored and queried as a calendar date value and is **never converted to a UTC instant**, so it cannot shift by a day during conversion.
3. Departure and arrival schedule times are local wall-clock times in Asia/Dhaka. They are displayed as local times with their offset and are not converted to UTC for display, search, or availability queries.
4. Audit timestamps (e.g. `createdAt`, `updatedAt`) may be stored as UTC instants, but must never be used to derive a journey date or schedule time.
5. Time-dependent business rules (BR-04 future departure, BR-08 cancellation cutoff) use the Asia/Dhaka clock.
6. Tests pin the timezone to Asia/Dhaka and include a near-midnight boundary case proving that a journey date does not shift.

**Amendment status:** `AGENTS.md` §3.6 originally required UTC on the wire and UTC storage. D-08 supersedes that rule for journey dates and schedule times, and `AGENTS.md` §3.6 was amended accordingly on 2026-11-30 with explicit approval. The exact wire format remains open as UD-10.

---

## 7. Acceptance criteria

Scenarios are written in Given/When/Then form and trace to requirements.

| ID | Covers | Acceptance criterion |
| --- | --- | --- |
| AC-01 | FR-01, BR-06 | **Given** an unused email, **when** a user registers with a password of at least 8 characters, **then** the account is created and the password is never stored or returned in plaintext. |
| AC-02 | FR-01, BR-06 | **Given** an email already registered, **when** registration is attempted again, **then** a structured `409` (or agreed validation code) is returned and no duplicate account exists. |
| AC-03 | FR-02, FR-03, BR-14 | **Given** valid credentials, **when** a user logs in, **then** a JWT is set as an HTTP-only cookie and protected endpoints are accessible; **when** they log out, **then** the token is invalidated server-side and cannot be reused even if the browser still holds the cookie value. Clearing the client cookie alone is not sufficient. |
| AC-04 | FR-04, FR-05, BR-13 | **Given** seeded trains and **no authentication**, **when** a visitor searches by origin, destination and date, **then** only trains serving both stops in the correct order on that date are returned, with times, duration, and per-class fares. |
| AC-05 | FR-06, BR-13 | **Given** a train and **no authentication**, **when** its details are viewed, **then** its stops appear in chronological order with departure/arrival times. |
| AC-06 | FR-07, BR-13 | **Given** a train/date/class and **no authentication**, **when** availability is viewed, **then** every seat is shown as free or booked, with no free seat that is already reserved. |
| AC-07 | FR-08, FR-09, FR-15, BR-02, BR-03, BR-05 | **Given** an authenticated passenger and 1–6 free seats, **when** they book them, **then** a booking is created with a server-derived fare and a unique human-readable reference, all seats become booked, and a request with 0 or 7+ seats is rejected. |
| AC-08 | NFR-01, BR-01, BR-09, D-06 | **Given** one free seat, **when** two users book it concurrently, **then** exactly one booking is created and the other receives a clear conflict response with refreshed availability; the guarantee is enforced by a database-level constraint. |
| AC-09 | BR-01 | **Given** a seat booked from A→C, **when** another user tries to book the same seat from C→D on the same train/date, **then** the request is rejected. |
| AC-10 | FR-10, FR-11, BR-07, BR-13 | **Given** two users with bookings, **when** either views the other's booking by ID, **then** access is denied; each can list and view only their own. |
| AC-11 | FR-12, BR-08 | **Given** an authenticated owner and a confirmed booking departing in the future, **when** they cancel it, **then** the **entire** booking becomes `cancelled` and **all** its seats become available again in one atomic operation. |
| AC-12 | FR-12, BR-08 | **Given** a booking whose departure has passed, **when** cancellation is attempted, **then** it is rejected and the seats remain unchanged. |
| AC-13 | FR-13 | **Given** malformed input, **when** any endpoint receives it, **then** a structured validation error is returned with no stack trace or internal details. |
| AC-14 | NFR-06 | **Given** the completed feature set, **when** the full test suite runs, **then** all tests pass and every P0 requirement has at least one automated test. |
| AC-15 | NFR-07 | **Given** a new endpoint or schema change, **when** it is delivered, **then** `api-contract.md` or `data-model.md` is updated in the same change. |
| AC-16 | FR-08, FR-10–FR-12, BR-13 | **Given** an unauthenticated visitor, **when** they attempt to create, list, view, or cancel a booking, **then** the request is rejected as unauthenticated and no booking data is returned. |
| AC-17 | FR-15, BR-15 | **Given** two newly created bookings, **when** their references are compared, **then** both are unique, human-readable, and distinct from the internal database identifiers. |
| AC-18 | NFR-11, BR-16, D-08 | **Given** a journey date of `2026-12-10` in Asia/Dhaka and a server/browser configured to a different timezone, **when** the journey is searched, stored, and displayed, **then** the date remains `2026-12-10` and schedule times display in Asia/Dhaka; a near-midnight boundary test proves no date shift. |
| AC-19 | FR-01, BR-06, D-05 | **Given** a password shorter than 8 characters, **when** registration is attempted, **then** it is rejected with a validation error and no account is created. |
| AC-20 | FR-16, BR-18 | **Given** a guest who has selected a train, date, class, and seats, **when** they log in or register, **then** the same selection is restored and they can proceed directly to booking. |
| AC-21 | FR-17, BR-04 | **Given** invalid search input (missing fields, origin = destination, or past date), **when** the user searches, **then** a helpful validation message is shown and no search is performed; **given** a valid search with no matches, **then** a helpful empty-results state is shown. |
| AC-22 | FR-18, BR-19 | **Given** a booking already in status `cancelled`, **when** cancellation is attempted again, **then** it is rejected gracefully with a clear message, its status stays `cancelled`, and seat availability is unchanged. |
| AC-23 | FR-19, BR-17 | **Given** any search result or booking summary, **when** a fare is displayed, **then** it is shown in BDT (৳) and is labelled as informational. |
| AC-24 | FR-20, BR-20 | **Given** an expired token during booking creation, **when** the request is rejected, **then** the user is redirected to login with a clear message, recoverable booking form data is preserved, and no booking is created. |

---

## 8. Out of scope for v1

- Payment processing, fare-calculation engines, refunds, invoices, and financial records.
- Station-staff roles, and any UI or API for managing trains, routes, schedules, fares, or seats. The UI-only role-assignment dashboard in `admin-dashboard.md` is a documented exception.
- Waitlists, quotas, RAC, seat maps with visual coach layouts, and seat preference rules beyond class selection.
- Return journeys, multi-leg/multi-train itineraries, and connections.
- Co-passenger details, group bookings beyond 6 seats, and booking on behalf of someone else.
- **Partial cancellation** of a booking (cancelling individual seats); cancellation is all-or-nothing (D-02).
- Email/SMS/push notifications, QR tickets, PDF generation, and printing.
- Mobile native apps, third-party login, **email verification**, and **password reset** — deferred to a future version (D-05), not pending a v1 decision.
- Deployment automation, production monitoring, and scale/load targets.

---

## 9. Resolved decisions

These were open in revision 0.1 and are now decided by review. They are not open for re-litigation without a new review.

| ID | Formerly | Decision | Trade-off / note |
| --- | --- | --- | --- |
| D-01 | UD-05 | Guests may search trains, view details, schedules, fares, and availability without an account. Authentication is required only for creating, viewing personal, and cancelling bookings. | Larger public surface; requires strict separation of public read endpoints from private booking endpoints (BR-13) and unauthenticated tests (AC-16). |
| D-02 | UD-04 | Cancellation is all-or-nothing for the entire booking; individual seats cannot be cancelled. | Simpler rules and atomicity; less flexibility for passengers. |
| D-03 | UD-06 (requirement) | Every booking must have a unique, human-readable booking reference; FR-15 promoted to P0. | Adds a generation/uniqueness concern; the format itself remains open as UD-06. |
| D-04 | UD-01 (policy) | JWT is delivered in an HTTP-only cookie. Logout must invalidate the token server-side; clearing the frontend cookie alone is insufficient. Production cookie settings (`Secure`, `SameSite`, path, bounded lifetime) apply. | Cookie auth introduces CSRF exposure and requires server-side revocation state, reducing JWT statelessness; exact mechanisms resolved by ADR-003 (`tokenVersion` + Origin check). |
| D-05 | UD-03 | Minimum password length is 8 characters. Email verification and password reset are deferred to a future version. | Lower account-recovery capability in v1; simpler scope. |
| D-06 | UD-02 (policy) | Database-level protection against double-booking is mandatory. The exact MongoDB mechanism is finalised via ADR before implementation. | Strong correctness guarantee; ADR needed before coding FR-08/FR-09. |
| D-07 | UD-09 | No strict numerical performance guarantees. Keep reasonable responsiveness as an expectation for the local demo. | Avoids unmeasured commitments; NFR-03 is qualitative. |
| D-08 | UD-10 (policy) | Railway schedules use Asia/Dhaka local time. Journey dates are calendar dates never converted to UTC instants; storage and handling must prevent date shifts (§6.3). | Conflicts with `AGENTS.md` §3.6; requires a documented amendment before implementation. Exact wire format remains open as UD-10. |

### 9.1 Owner decisions applied in v1.1 (2026-11-30)

These were flagged as ambiguities in `project-scope.md` and decided by the owner. They add the requirement IDs below; they do not add a new role or phase to v1.

| Decision | Resolution | Requirement / rule / acceptance IDs |
| --- | --- | --- |
| AMB-01 | Schedule viewing only in v1; editing later (Phase 4). | FR-06, BR-12 (no change needed) |
| AMB-02 | Numbered seat list, not a visual seat map. | FR-07, FR-08 (no change needed) |
| AMB-03 | Payment is Phase 3 only; no payment in v1. | BR-11, C-02 (no change needed) |
| AMB-04 | Railway management is Phase 4, after payments. | C-01 (no v1 change needed) |
| AMB-05 | Preserve selected train and seats through login. | FR-16, BR-18, AC-20 |
| AMB-06 / AMB-07 | Helpful validation and empty states. | FR-17, AC-21 |
| AMB-08 | Reject repeated cancellation gracefully. | FR-18, BR-19, AC-22 |
| AMB-11 | Display fares in BDT (৳). | FR-19, BR-17, AC-23 |
| AMB-12 | Token expiry → login redirect with clear message and preserved recoverable form data. | FR-20, BR-20, AC-24 |

**Still open (not decided here):** AMB-09 (assumptions A-01, A-02, A-04, A-05, A-08) and AMB-10 (UD-06 reference format, UD-10 date wire format).

---

## 10. Technical decision status

The technical items below were open at v1.1 and are now **resolved by accepted ADRs** (2026-11-30). IDs are retained for traceability.

| ID | Decision | Status / resolution |
| --- | --- | --- |
| UD-01 | JWT revocation mechanism and cookie configuration | Resolved — ADR-003 (accepted): httpOnly cookie, `tokenVersion`, `SameSite=Lax`, bounded expiry. |
| UD-02 | MongoDB multi-seat atomicity / double-booking mechanism | Resolved — ADR-004 (accepted): unique reservation index + transaction; local replica set required. |
| UD-06 | Booking reference format | Resolved — ADR-007 (accepted): `RTB-YYYYMMDD-XXXXXX` with unique index and bounded retry. |
| UD-07 | Exact fields beyond the FR-05/FR-06 minimum | **Open** — keep the documented minimum until confirmed; avoid speculative fields. |
| UD-08 | MongoDB driver and validation library | Resolved — ADR-005 revised 2026-12-01: native MongoDB driver + `express-validator` (Mongoose + Zod rejected). |
| UD-10 | Schedule date/time wire format and date library | Resolved — ADR-006 (accepted): `YYYY-MM-DD` + local `HH:mm` with Asia/Dhaka metadata; Luxon. |
| UD-11 | CSRF protection approach | Resolved — ADR-003 (accepted): `SameSite=Lax` + Origin/Referer check. |

**Product assumptions (AMB-09):** A-01, A-02, A-04, A-05 and A-08 were confirmed by the owner on 2026-11-30; in particular A-08 establishes the passenger's origin-stop departure as the cancellation cutoff. They are no longer open.

---

## 11. Approval

Approved by the project owner on 2026-11-30. Both items below were approved;
the `AGENTS.md` amendment was applied on the same date.

- [x] Draft revision 2 accepted as **FINAL** (version 1.0).
- [x] `AGENTS.md` §3.6 amendment approved and applied (Asia/Dhaka schedule handling supersedes the UTC-only rule for journey dates and schedule times).
- [x] Amendment to v1.1 approved on 2026-11-30: FR-16…FR-20, BR-17…BR-20 and AC-20…AC-24 added from owner decisions AMB-05/06/07/08/11/12 (§9.1).
- [x] Architecture approved on 2026-11-30: ADR-001…ADR-008 accepted; technical items UD-01/02/06/08/10/11 resolved (§10).
- [x] Product assumptions A-01/A-02/A-04/A-05/A-08 confirmed on 2026-11-30 (AMB-09); A-08 sets the origin-stop cancellation cutoff.
- [ ] Changes requested (none; future changes require a new review).

**Reviewer notes:** UD-07 (extra search/detail fields) remains open. The original note said no implementation existed; implementation began on 2026-12-05.
