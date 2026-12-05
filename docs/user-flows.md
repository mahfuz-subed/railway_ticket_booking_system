# User Flows — Railway Ticket Booking System

> **Status: DRAFT for review (v0.3).** Derived from `PRD.md` (FINAL, v1.1) and
> `project-scope.md` v0.3. Owner decisions of 2026-11-30 are applied, and the
> five that added v1 behaviour now have requirement IDs in PRD v1.1.
> Ambiguity IDs refer to `project-scope.md` §7.

**Version:** 0.3 · **Date:** 2026-11-30

---

## 0. Owner decisions applied

| ID | Decision | Requirement trace in PRD v1.1 |
| --- | --- | --- |
| AMB-01 | Schedule viewing only in v1; editing later (Phase 4) | FR-06, BR-12 |
| AMB-02 | Numbered seat list, not visual map | FR-07, FR-08 |
| AMB-03 | Payment Phase 3 only | BR-11, C-02 |
| AMB-04 | Railway management Phase 4, after payments | C-01 |
| AMB-05 | Preserve selected train and seats after login | FR-16, BR-18, AC-20 |
| AMB-06/07 | Helpful validation and empty states | FR-17, AC-21 |
| AMB-08 | Reject repeated cancellation gracefully | FR-18, BR-19, AC-22 |
| AMB-11 | Fares in BDT (৳) | FR-19, BR-17, AC-23 |
| AMB-12 | Token expiry → login redirect with clear message, preserve recoverable form data | FR-20, BR-20, AC-24 |

**Resolved:** AMB-09 (A-01/A-02/A-04/A-05/A-08 confirmed 2026-11-30; A-08 = origin-stop departure cutoff), AMB-10 (ADR-006/007), and all database-design flags DD-01…DD-14. **Still open:** UD-07 only.

---

## 1. Roles and user stories

### 1.1 R-00 — Guest (unauthenticated)

| ID | User story | Trace | Phase |
| --- | --- | --- | --- |
| US-G-01 | As a Guest, I want to search trains by origin, destination, and date so that I can see which trains could take me there. | FR-04, AC-04 | MVP |
| US-G-02 | As a Guest, I want results with times, duration, and per-class fares in BDT so that I can compare options without logging in. | FR-05, FR-19, BR-17, AC-04, AC-23 | MVP |
| US-G-03 | As a Guest, I want to view a train's ordered stops and times so that I can confirm it serves my journey. | FR-06, AC-05 | MVP |
| US-G-04 | As a Guest, I want to see free and booked seats in a numbered list so that I know whether booking is worthwhile. | FR-07, AC-06, AMB-02 | MVP |
| US-G-05 | As a Guest who tries to book, I want to be told I must authenticate so that I know what to do next. | BR-13, AC-16 | MVP |
| US-G-06 | As a Guest, I want helpful validation messages and a helpful empty-results state so that I understand and can correct my search. | FR-17, AC-21 | MVP |

### 1.2 R-01 — Passenger (registered)

| ID | User story | Trace | Phase |
| --- | --- | --- | --- |
| US-P-01 | As a Passenger, I want to register with an email and a password of at least 8 characters so that I can book. | FR-01, BR-06, AC-01/02/19 | MVP |
| US-P-02 | As a Passenger, I want to log in and stay authenticated via an httpOnly cookie so that I can access booking features. | FR-02, BR-14, AC-03 | MVP |
| US-P-03 | As a Passenger, I want logging out to invalidate my token server-side so that my session cannot be reused. | FR-03, D-04, AC-03 | MVP |
| US-P-04 | As a Passenger, I want to select 1–6 seats from a numbered list and get an immediate booking outcome so that I never assume a seat is mine when it is not. | FR-08, FR-09, BR-02/03, AC-07/08 | MVP |
| US-P-05 | As a Passenger, I want a unique human-readable reference for every booking so that I can identify it later. | FR-15, BR-15, AC-17 | MVP |
| US-P-06 | As a Passenger, I want to list and open only my own bookings so that I can review my journeys privately. | FR-10, FR-11, BR-07, AC-10 | MVP |
| US-P-07 | As a Passenger, I want to cancel my whole booking before departure and have its seats released so that I can correct mistakes. | FR-12, BR-08, AC-11/12 | MVP |
| US-P-08 | As a Passenger, I want clear validation and conflict messages so that I understand why an action failed. | FR-13, BR-09, AC-13 | MVP |
| US-P-09 | As a Passenger, I want my selected train and seats preserved when I log in or register so that I do not have to search again. | FR-16, BR-18, AC-20 | MVP |
| US-P-10 | As a Passenger, I want to be redirected to login with a clear message if my token expires, keeping my recoverable booking form data, so that I can resume instead of losing my work. | FR-20, BR-20, AC-24 | MVP |
| US-P-11 | As a Passenger, I want a repeated cancellation rejected gracefully so that I get a clear response instead of a confusing error. | FR-18, BR-19, AC-22 | MVP |
| US-P-12 | As a Passenger, I want the fare shown in BDT so that the informational price is unambiguous. | FR-19, BR-17, AC-23 | MVP |

### 1.3 R-02 — Developer / seeder (non-interactive)

| ID | User story | Trace | Phase |
| --- | --- | --- | --- |
| US-D-01 | As a Developer, I want a seed script that creates trains, stops, seats, and fares so that the demo has deterministic inventory. | FR-14, BR-12, NFR-10 | MVP |
| US-D-02 | As a Developer, I want inventory to be read-only through the API so that passengers cannot mutate schedules or seats. | BR-12, C-03, AMB-01 | MVP |

### 1.4 Future roles — NOT approved (placeholders only)

| Role | Candidate capability | Status |
| --- | --- | --- |
| Administrator | Create/edit trains, routes, stops, schedules, fares, seats | Not in v1 (C-01, PRD §8). Phase 4, after payments (AMB-01/AMB-04). |
| Station staff | Look up bookings, assist passengers | Not in v1; no permissions defined (AMB-04, still open). |
| Payment system | Capture payment, issue refunds | Not in v1 (BR-11). Phase 3 (AMB-03); provider and rules still open. |

Do not implement or design endpoints for these roles without a PRD amendment.
**2026-12-05 note:** the role values and the admin role-assignment page/endpoint
are a documented scope addition (`PRD.md` C-01, `admin-dashboard.md`, ADR-010);
operator screens and inventory management remain out of scope. **Accepted
2026-12-05:** `role-based-dashboard.md` and ADR-012 add only an operator
placeholder page plus role-based route guards; no operator actions are defined.

---

## 2. Main user journeys

### 2.1 J-01 — Guest discovers a journey (search → schedule → availability)

```mermaid
flowchart TD
    A[Guest opens app] --> B[Enter origin, destination, journey date]
    B --> C{Input valid?}
    C -- No --> D[Helpful validation error - FR-17 / AC-21]
    C -- Yes --> E[Search results with BDT fares - FR-04 / FR-05 / FR-19]
    E --> F{Matching trains?}
    F -- No --> G[Helpful empty state - FR-17 / AC-21]
    F -- Yes --> H[Open train details: ordered stops and times - FR-06]
    H --> I[Choose class and view numbered seats - FR-07 / AMB-02]
    I --> J{Wants to book?}
    J -- No --> K[Continue browsing]
    J -- Yes --> L[Prompt login or register - BR-13]
    L --> M{Authenticated?}
    M -- No --> N[Auth flow J-04; preserve selected train and seats - FR-16 / AC-20]
    M -- Yes --> J02[Continue to J-02 booking]
```

**Notes**
- All steps through `I` are guest-accessible (D-01, BR-13).
- Date handling uses Asia/Dhaka calendar dates (BR-16, AC-18); wire format open (UD-10).

### 2.2 J-02 — Passenger books seats

```mermaid
flowchart TD
    A[Authenticated passenger with preserved train, date, class] --> B[View available numbered seats - FR-07]
    B --> C[Select 1 to 6 free seats - FR-08 / BR-02]
    C --> D{Selection valid?}
    D -- No --> E[Helpful validation error - F-05 / F-06]
    D -- Yes --> F[Submit booking request]
    F --> T{Token still valid?}
    T -- No --> T1[Redirect to login with clear message; preserve recoverable form data - FR-20 / AC-24]
    T -- Yes --> G{Seats still free server-side?}
    G -- No --> H[409 conflict - BR-09 / F-07]
    H --> I[Refresh availability and reselect]
    I --> F
    G -- Yes --> J[Atomic reservation - FR-09 / UD-02]
    J --> K[Generate unique reference - FR-15 / UD-06]
    K --> L[Show confirmation: reference, journey, BDT fare, status]
    L --> M[Proceed to J-03 management]
```

**Alternative: unauthenticated attempt** → rejected before any booking data is created (BR-13, AC-16, F-04).

**Booking sequence (conflict path):**

```mermaid
sequenceDiagram
    actor P as Passenger
    participant UI as Client
    participant API as Express API
    participant DB as MongoDB
    P->>UI: Choose numbered seats for train/date/class
    UI->>API: POST booking with selected seats
    API->>API: Validate auth, input, seat count (BR-02/03/13)
    API->>DB: Reserve all seats atomically (UD-02 ADR)
    alt All seats free
        DB-->>API: Reserved
        API-->>UI: 201 + booking reference (FR-15)
        UI-->>P: Confirmation with BDT fare (FR-19)
    else Any seat taken
        DB-->>API: Conflict
        API-->>UI: 409 structured error (BR-09)
        UI-->>P: Conflict message + refreshed availability
    end
```

**Notes**
- No payment step exists; fares are informational in BDT (BR-11, FR-19, AMB-03).

### 2.3 J-03 — Passenger manages bookings (list → detail → cancel)

```mermaid
flowchart TD
    A[Passenger opens My Bookings] --> B[List own bookings - FR-10]
    B --> C[Open a booking - FR-11]
    C --> D{Action?}
    D -- View only --> E[Show details: reference, journey, seats, BDT fare, status]
    D -- Cancel --> F{Still authenticated and owner?}
    F -- No --> G[Access denied - AC-10 / AC-16]
    F -- Yes --> Q{Booking already cancelled?}
    Q -- Yes --> M[Reject gracefully with clear message - FR-18 / AC-22]
    Q -- No --> H{Departure in future?}
    H -- No --> I[Cancellation rejected - BR-08 / AC-12]
    H -- Yes --> J[Cancel entire booking atomically - BR-08]
    J --> K[Status becomes cancelled; all seats released - AC-11]
    K --> N[Confirmation shown]
```

**Notes**
- Cancellation is all-or-nothing (D-02); no partial seat cancellation and no refund (BR-11).
- "Departure" reference point is the passenger's origin stop (A-08 confirmed 2026-11-30).

### 2.4 J-04 — Registration, login, logout

```mermaid
flowchart TD
    A[Guest] --> B{Account exists?}
    B -- No --> C[Register: email + password >= 8 chars - FR-01]
    C --> D{Email unique and password valid?}
    D -- No --> E[Validation error - AC-01/02/19]
    D -- Yes --> F[Account created]
    B -- Yes --> G[Login - FR-02]
    G --> H{Credentials valid?}
    H -- No --> I[Auth failure - F-03]
    H -- Yes --> J[JWT set as httpOnly cookie - BR-14]
    F --> K[Return to originating journey with selection preserved - FR-16 / AC-20]
    J --> K
    K --> L[Logout - FR-03]
    L --> M[Server-side invalidation - AC-03; mechanism UD-01]
```

---

## 3. Alternative flows

| ID | Journey | Alternative | Expected handling | Trace |
| --- | --- | --- | --- | --- |
| ALT-01 | J-01 | Origin = destination | Helpful validation error explaining the problem | FR-17, AC-21 |
| ALT-02 | J-01 | Journey date in past or unsupported | Helpful validation error | FR-17, AC-21 |
| ALT-03 | J-01 | No trains match | Helpful empty state, not a blank page | FR-17, AC-21 |
| ALT-04 | J-01 | Guest wants to book but is not logged in | Prompt login/register; preserve selected train and seats and return to booking | BR-13, FR-16, AC-20 |
| ALT-05 | J-01 | Train has no seats in chosen class | Availability view shows no free seats; booking cannot proceed | FR-07, BR-03, FR-17 |
| ALT-06 | J-02 | More than 6 seats selected | Reject; user reselects | BR-02, AC-07 |
| ALT-07 | J-02 | A selected seat becomes taken before submit | `409` conflict, no booking created, refresh availability | BR-09, AC-08 |
| ALT-08 | J-02 | Token expires mid-booking | Redirect to login with a clear message; preserve recoverable booking form data | FR-20, BR-20, AC-24 |
| ALT-09 | J-03 | User opens another passenger's booking by ID | Access denied | BR-07, AC-10 |
| ALT-10 | J-03 | Cancellation attempted after departure | Rejected, seats unchanged | BR-08, AC-12 |
| ALT-11 | J-03 | Booking already cancelled | Reject gracefully with a clear message | FR-18, BR-19, AC-22 |
| ALT-12 | J-04 | Duplicate email / short password | Validation error | AC-01, AC-02, AC-19 |

---

## 4. Failure scenarios and expected behaviour

Legend — **Defined**: backed by PRD v1.1. **Flagged**: not specified; do not assume. **Future**: unapproved later phase.

| ID | Scenario | Trigger | Expected behaviour | Status |
| --- | --- | --- | --- | --- |
| F-01 | Invalid search input | Missing origin/destination, malformed date, origin = destination, past date | Helpful validation error; no search performed; structured error shape | Defined (FR-17, AC-21) |
| F-02 | No search results | No train serves origin→destination on date | Helpful empty-results state | Defined (FR-17, AC-21) |
| F-03 | Failed login | Wrong credentials, revoked token | Auth failure; no booking access; exact message not specified | Defined (AC-03, AC-16) |
| F-04 | Unauthenticated booking action | Guest creates/lists/views/cancels booking | Rejected as unauthenticated; no booking data returned | Defined (BR-13, AC-16) |
| F-05 | Invalid seat selection | Seat does not exist, wrong class, already booked | Rejected; no booking created | Defined (BR-03, AC-07) |
| F-06 | Booking size out of range | 0 or 7+ seats | Rejected with validation error | Defined (BR-02, AC-07) |
| F-07 | Concurrent seat conflict | Two passengers reserve same seat | Exactly one booking; other gets `409` and refreshed availability | Defined (BR-09, AC-08, NFR-01) |
| F-08 | Past-departure booking | Journey departure not in future | Rejected; no seats reserved | Defined (BR-04) |
| F-09 | Foreign booking access | Passenger requests another's booking | Access denied | Defined (BR-07, AC-10) |
| F-10 | Booking not found | Unknown booking ID/ref | Behaviour not defined beyond generic error shape | Flagged (FR-13 only) |
| F-11 | Repeat cancellation | Booking already `cancelled` | Rejected gracefully with a clear message; seats unchanged | Defined (FR-18, BR-19, AC-22) |
| F-12 | Cancellation after departure | Departure passed | Rejected; seats remain unchanged | Defined (BR-08, AC-12) |
| F-13 | Token expiry during booking | Cookie/token expires mid-flow | Redirect to login with clear message; preserve recoverable booking form data; no booking created | Defined (FR-20, BR-20, AC-24); mechanism UD-01 |
| F-14 | Date shift near midnight | Server/browser in non-Asia/Dhaka timezone | Journey date unchanged; schedule times shown in Asia/Dhaka | Defined (BR-16, AC-18, NFR-11) |
| F-15 | Malformed request body | Invalid JSON / wrong types | Structured validation error, no stack trace | Defined (FR-13, AC-13) |
| F-16 | Database unavailable | Seed not run / DB connection fails | Generic error; no partial booking; details logged server-side | Partly defined (NFR-09); exact user message not specified |
| F-17 | Inventory not seeded | Search with empty database | Undefined | Flagged (FR-14 seed responsibility) |
| F-18 | Booking reference collision | Generated ref already exists | Must not produce a duplicate; no booking created | Defined as invariant (BR-15, AC-17); generation UD-06 |
| F-19 | Payment declined / refund requested | Any payment interaction | Out of v1 — no payment step exists | Future: Phase 3 (BR-11, AMB-03) |
| F-20 | Staff tries to edit a schedule | Admin/staff action | No such role or endpoint in v1 | Future: Phase 4 after payments (C-01, AMB-01/04) |

---

## 5. Requested-topic coverage

| Topic | v1 flow in this document | Out-of-v1 status |
| --- | --- | --- |
| Searching | J-01, US-G-01/02/06, FR-17 helpful validation/empty states | — |
| Scheduling | J-01 step H (view only, FR-06) | Editing: Phase 4, after payments (F-20, AMB-01/04) |
| Seat selection | J-01 step I, J-02 steps B–C (numbered list), FR-16 preservation | Visual map confirmed out of scope (AMB-02) |
| Booking | J-02, US-P-04/05/09/10/12, sequence diagram | — |
| Payment | None — fares informational in BDT (BR-11, FR-19) | Phase 3 only (§1.4, F-19, AMB-03) |
| Cancellation | J-03, US-P-07/11, F-10–F-12 | Partial cancellation/refunds out of scope (D-02, Phase 3) |
| Railway management | None — seed script only (FR-14) | Phase 4, after payments (§1.4, F-20, AMB-04) |

---

## 6. How to use this document

- Implement only flows traced to P0 requirements in PRD v1.1.
- Treat **Flagged** rows as open questions: F-10 and F-17 still have no agreed behaviour; AMB-09/AMB-10 are resolved and only UD-07 remains open at product level.
- Treat **Future** rows as out of scope until the PRD is amended.
- When a flow changes, update this document and the PRD acceptance criteria in the same change (`PRD.md` NFR-07).
- Technical choices in `project-scope.md` §5.3 are resolved by accepted ADR-003…ADR-008; AMB-09 and all DD-01…DD-14 flags are resolved. Only UD-07 remains open.
