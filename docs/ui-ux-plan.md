# UI/UX Plan — Railway Ticket Booking System

> **Status: FINAL — approved 2026-12-01. No frontend implementation.**
> Derived from `PRD.md` v1.1 (FINAL), `user-flows.md` v0.3, `architecture.md`
> v1.0 (FINAL) and `api-specification.md` v1.0 (FINAL).
> Passenger/Guest screens are v1 scope. **Railway operator and administrator
> screens are FUTURE Phase 4 concepts only** (C-01, AMB-04) and are not
> implementation-ready. Any UI dependency beyond Tailwind CSS needs approval
> under `AGENTS.md` §7.

> **Revision 2026-12-04:** the owner requested a UI-only admin dashboard and
> role-assignment page. `admin-dashboard.md` is the only exception to the
> "future only" notes below; all other operator/admin screens stay future work.
> **Revision 2026-12-05 (accepted):** `role-based-dashboard.md` adds a narrow
> exception — a role-filtered sidebar, server-checked route guards and an
> operator placeholder page. Real operator tools remain future work.
> **Revision 2026-12-05 (proposed):** `operator-train-form.md` adds one UI-only
> train entry form for operators; P-F04 inventory management remains future.

**Version:** 1.0 (final) · **Date:** 2026-12-01

---

## 1. Scope and principles

### 1.1 Scope
| Audience | Status in this plan |
| --- | --- |
| Guest (R-00) | Full page inventory, navigation, wireframes and states — v1. |
| Passenger (R-01) | Full page inventory, navigation, dashboard, wireframes and states — v1. |
| Developer/seeder (R-02) | No UI — seed script only (FR-14). |
| Railway operator / station staff | **FUTURE — NOT IN v1.** Concept dashboard only (Phase 4, after payments). |
| Administrator | **FUTURE — NOT IN v1.** Concept dashboard only (Phase 4, after payments). |

### 1.2 UI principles
1. **Guest-first browsing:** search, schedules, fares and availability need no account (BR-13).
2. **Authentication only at commitment:** ask for login when the passenger books, and restore the selection (FR-16).
3. **Never imply a payment:** fares are informational in BDT; no checkout step, price total labelled "fare" only (BR-11/FR-19).
4. **Honest states:** loading, empty and error states are designed, not afterthoughts (FR-17).
5. **Asia/Dhaka everywhere:** dates and times shown with a visible timezone note (BR-16).
6. **Accessible by default:** keyboard reachable, labelled, high contrast, no colour-only meaning (NFR-05).

---

## 2. Sitemap and page inventory

### 2.1 Sitemap (v1 solid; future dashed in description)

```mermaid
flowchart TD
    Home["/ — Home + search form"] --> Results["/search — Search results"]
    Results --> Train["/trains/[trainNumber] — Detail + schedule"]
    Train --> Seats["/trains/[trainNumber]/seats — Seat selection"]
    Seats --> Login["/login"]
    Seats --> Register["/register"]
    Login --> Seats
    Register --> Seats
    Seats --> Confirm["/booking/confirmation/[reference]"]
    Confirm --> Bookings["/bookings — Passenger dashboard"]
    Home --> Login
    Home --> Register
    Home --> Bookings
    Bookings --> Detail["/bookings/[reference] — Booking detail + cancel"]
    Detail --> Bookings
    Home --> NotFound["/404 — Not found"]
    Home --> Error["/error — Generic error page"]
```

Future Phase 4 branches (not implemented):
`/operator` (staff lookup/assistance) and `/admin` (inventory management),
both `FUTURE — NOT IN v1`.

### 2.2 Page inventory — v1

| ID | Route | Page | Audience | Purpose / requirement | Data source |
| --- | --- | --- | --- | --- | --- |
| P-01 | `/` | Home + search | Guest, Passenger | Enter origin, destination, journey date (FR-04, FR-17) | None until submit |
| P-02 | `/search` | Search results | Guest, Passenger | Compare trains, times, duration, BDT fares (FR-05, FR-19); empty state (FR-17) | API-T01 |
| P-03 | `/trains/[trainNumber]` | Train detail + schedule | Guest, Passenger | Ordered stops and local times (FR-06) | API-T02 |
| P-04 | `/trains/[trainNumber]/seats` | Seat selection | Guest, Passenger | Numbered seat list, choose 1–6 (FR-07, FR-08, BR-02) | API-S01, API-B01 |
| P-05 | `/login` | Login | Guest | Authenticate, return to saved selection (FR-02, FR-16) | API-A02 |
| P-06 | `/register` | Register | Guest | Create account, return to saved selection (FR-01, FR-16) | API-A01 |
| P-07 | `/booking/confirmation/[reference]` | Booking confirmation | Passenger | Show reference, journey, seats, informational fare (FR-15, FR-19) | API-B03 |
| P-08 | `/bookings` | Passenger dashboard | Passenger | List own bookings (FR-10) | API-B02 |
| P-09 | `/bookings/[reference]` | Booking detail + cancel | Passenger | Detail (FR-11), whole-booking cancel (FR-12), repeat-cancel handling (FR-18) | API-B03, API-B04 |
| P-10 | `/404` | Not found | All | Unknown route or resource | None |
| P-11 | `/error` | Generic error | All | Unexpected client failure (AC-13) | None |

**Route note (UI-01 confirmed):** P-04 is the client route
`/trains/[trainNumber]/seats`; the API remains
`GET /api/trains/{trainNumber}/availability`. Selecting a class may use a query
parameter (`?class=AC`) on the same page — no new endpoint.

### 2.3 Page inventory — FUTURE, NOT IN v1

| ID | Route | Concept page | Audience | Status |
| --- | --- | --- | --- | --- |
| P-F01 | `/operator` | Staff dashboard: booking lookup, today's departures, assistance queue | Station staff | FUTURE Phase 4; permissions remain undefined (UI-05 confirmed) |
| P-F02 | `/operator/bookings/[reference]` | Assisted booking view | Station staff | FUTURE; ownership/privacy rules undefined (UI-05 confirmed) |
| P-F03 | `/admin` | Admin dashboard: inventory and booking oversight | Administrator | Inventory/booking oversight remains FUTURE; the separate UI-only `/dashboard` and `/dashboard/roles` pages are in scope per `admin-dashboard.md` |
| P-F04 | `/admin/trains` | Train/route/schedule/fare/seat management | Administrator | FUTURE; would replace seed-only inventory (BR-12) |

Except for the UI-only admin dashboard and role-assignment page in
`admin-dashboard.md`, do not create these routes, links or navigation entries
in v1. Operator pages (P-F01/P-F02), inventory management (P-F04) and all other
admin pages stay future work.

---

## 3. Navigation structure

### 3.1 Global navigation

```mermaid
flowchart LR
    Header["App header"] --> Guest["Guest: Search · Login · Register"]
    Header --> Passenger["Passenger: Search · My Bookings · Account menu"]
    Header --> Footer["Footer: Asia/Dhaka notice · Fare notice"]
    Guest --> SearchFlow["Search → results → train → seats"]
    Passenger --> SearchFlow
    Passenger --> DashboardFlow["My Bookings → booking detail → cancel"]
    SearchFlow --> AuthPrompt["Login/Register prompt preserved selection"]
    AuthPrompt --> SearchFlow
```

- **Header:** brand mark + "Railway Tickets", primary nav, auth actions.
- **Guest nav:** `Search`, `Log in`, `Register`.
- **Passenger nav:** `Search`, `My Bookings`, account menu (email, `Log out`).
- **Footer:** "All times in Asia/Dhaka (UTC+06:00)" and "Fares shown in BDT, informational only — no payment is taken."
- **Mobile (<640px):** hamburger menu toggles the same items; active item marked with `aria-current="page"`.
- Protected pages redirect to `/login` with a clear message and preserved form data (FR-20/AC-24).

### 3.2 Wayfinding rules
- Breadcrumbs on P-03/P-04/P-09: `Home › Search › Train › Seats` or `Home › My Bookings › Booking`.
- After login/register: return to the page that triggered auth, with train/date/class/seats restored (FR-16).
- After booking: go to P-07 confirmation; from there, a direct link to P-09 and P-08.
- Cancel is a destructive action requiring explicit confirmation (§6.8).

---

## 4. Dashboard layouts

### 4.1 Passenger dashboard — `/bookings` (v1)

```
+---------------------------------------------------------------+
| Header: Railway Tickets   Search   My Bookings   ▾ account     |
+---------------------------------------------------------------+
| My Bookings                                     [Search trains]|
+---------------------------------------------------------------+
| [ Confirmed: N ]   [ Cancelled: N ]   (informational counts)  |
+---------------------------------------------------------------+
| Filter: none in v1  |  Sorted: newest first                    |
+----------------------+----------------------------------------+
| Reference       | Journey/Date        | Status   | Action    |
| RTB-20261210-.. | T101 DAC→CHT 10 Dec | confirmed| View ›     |
| RTB-20261209-.. | T102 DAC→SYL 09 Dec | cancelled| View ›     |
+----------------------+----------------------------------------+
| Empty: "You have no bookings yet." [Search trains]            |
+---------------------------------------------------------------+
| Footer: Times Asia/Dhaka · Fares informational in BDT         |
+---------------------------------------------------------------+
```

- Counts are **UI convenience only** (not a PRD requirement) — retained by owner decision (UI-02 confirmed).
- On mobile, table rows become stacked booking cards.
- Status is shown as text + colour (never colour alone).

### 4.2 Seat-selection "dashboard" — P-04 (v1)

```
+---------------------------------------------------------------+
| T101 · DAC → CHT · 2026-12-10 · times in Asia/Dhaka           |
+---------------------------+-----------------------------------+
| Class tabs                | Selection summary (sticky)        |
| [ AC ] [ NON_AC ]         | Train: T101                       |
|                           | Date: 2026-12-10                  |
| Numbered seats (list)     | Seats: 11, 13                     |
| [11 free] [12 booked]     | Fare: ৳2500.00 (informational)    |
| [13 free] [14 free]       | [Continue to booking]             |
|                           | Helper: choose 1–6 seats          |
+---------------------------+-----------------------------------+
```

### 4.3 FUTURE dashboards — concepts only (except the in-scope UI-only pages in admin-dashboard.md)

**Operator (P-F01):**
```
+---------------------------------------------------------------+
| Operator console (FUTURE Phase 4)                              |
| [Today's departures] [Booking lookup] [Assistance queue]       |
| Search by reference: [________] [Look up]                       |
| Note: permissions undefined; placeholder only (UI-05).        |
+---------------------------------------------------------------+
```

**Administrator (P-F03):**
```
+---------------------------------------------------------------+
| Admin console (FUTURE Phase 4)                                 |
| [Trains] [Routes] [Schedules] [Fares] [Seats] [Bookings]        |
| Overview: seeded inventory status · change history (concept)   |
| Note: would replace seed-only inventory; needs PRD amendment.  |
+---------------------------------------------------------------+
```

---

## 5. Low-fidelity wireframes (ASCII)

### 5.1 P-01 Home / search — desktop

```
+---------------------------------------------------------------+
| Rail logo | Railway Tickets    Search   Log in   Register      |
+===============================================================+
|              Find your train                                   |
|   From [DAC ▾]  To [CHT ▾]  Date [2026-12-10]  [Search trains]  |
|   Helper: dates and times are shown in Asia/Dhaka              |
+---------------------------------------------------------------+
| Why book here?  • Search without an account                    |
|                 • See available seats before booking           |
+---------------------------------------------------------------+
| Footer: Times Asia/Dhaka · Fares in BDT, informational         |
+---------------------------------------------------------------+
```

**Mobile (<640px):**
```
+---------------------------+
| ☰  Railway Tickets        |
+---------------------------+
| Find your train           |
| From  [DAC ▾]             |
| To    [CHT ▾]             |
| Date  [2026-12-10]        |
| [   Search trains   ]     |
| Times in Asia/Dhaka       |
+---------------------------+
```

### 5.2 P-02 Search results

```
+---------------------------------------------------------------+
| ← Edit search   DAC → CHT · 2026-12-10 · N trains found        |
+---------------------------------------------------------------+
| T101 Intercity 101                                             |
| DAC 08:00 ───── 8h 30m ───── 16:30 CHT                         |
| Fares: AC ৳1250.00 · NON_AC ৳800.00 (informational)            |
| [View schedule & seats ›]                                      |
+---------------------------------------------------------------+
| T102 ...                                                       |
+---------------------------------------------------------------+
| Empty: "No trains match this route and date."                  |
|        [Change stations] [Choose another date]                 |
+---------------------------------------------------------------+
```

### 5.3 P-03 Train detail + schedule

```
+---------------------------------------------------------------+
| ← Results    T101 Intercity 101 · Asia/Dhaka (+06:00)          |
+---------------------------------------------------------------+
| Stops (chronological)                                          |
|  0  DAC  Dhaka          dep 08:00                              |
|  1  MYM  Mymensingh     arr 09:20 dep 09:25                    |
|  2  ...                                                        |
|  3  CHT  Chittagong     arr 16:30                              |
+---------------------------------------------------------------+
| Fares: AC ৳1250.00 · NON_AC ৳800.00 (informational)            |
| [View seats for 2026-12-10 ›]                                  |
+---------------------------------------------------------------+
```

### 5.4 P-04 Seat selection (also see §4.2)

```
+---------------------------------------------------------------+
| ← Schedule   T101 · DAC → CHT · 2026-12-10                     |
+---------------------------+-----------------------------------+
| Class: [AC] [NON_AC]      | Selected: 11, 13                   |
| [11 free] [12 booked]     | Fare: ৳2500.00 (informational)    |
| [13 free] [14 free]       | [Continue to booking]             |
| [15 free] [16 free]       | Choose 1–6 seats                   |
+---------------------------+-----------------------------------+
```

- Booked seats are disabled with a visible "booked" label, not just greyed out.
- Selecting a 7th seat is prevented with an inline message (BR-02).

### 5.5 P-05 / P-06 Login and register

```
+---------------------------+
| Log in                    |
| Email    [______________] |
| Password [______________] |
| [ Remembered selection:   |
|   T101 · 2026-12-10 ·     |
|   seats 11,13 ]           |
| [    Log in   ]           |
| No account? Register      |
| Error: invalid credentials|
+---------------------------+
```

```
+---------------------------+
| Register                  |
| Email    [______________] |
| Password [______________] |  (>= 8 characters)
| [ Create account ]        |
| Error: email already used |
+---------------------------+
```

### 5.6 P-07 Booking confirmation

```
+---------------------------------------------------------------+
| ✓ Booking confirmed                                            |
| Reference: RTB-20261210-ABC123  [Copy]                         |
| T101 · DAC → CHT · 2026-12-10                                  |
| Seats: 11, 13 · AC                                             |
| Fare: ৳2500.00 (informational — no payment taken)              |
| [View booking] [My Bookings] [Search another train]            |
+---------------------------------------------------------------+
```

### 5.7 P-09 Booking detail and cancel

```
+---------------------------------------------------------------+
| ← My Bookings   Booking RTB-20261210-ABC123                    |
| Status: confirmed                                              |
| T101 · DAC → CHT · 2026-12-10 · AC · seats 11,13               |
| Fare: ৳2500.00 (informational)                                 |
| [Cancel booking]                                               |
+---------------------------------------------------------------+
```

Cancel confirmation dialog:
```
+---------------------------------------+
| Cancel this booking?                  |
| All 2 seats will be released.         |
| No refund applies (no payment taken). |
| [Keep booking]  [Yes, cancel]         |
+---------------------------------------+
```

### 5.8 Loading, empty and error patterns

The copy below is approved for these states (UI-03 confirmed).

```
Loading list:  [░░░░ train card ░░░░] [░░░░ train card ░░░░]
Loading action: [Creating booking…]  (button disabled, spinner)

Empty search:  "No trains match this route and date." + suggestions
Empty seats:   "No seats available in AC for this date." + [Other class]
Empty bookings:"You have no bookings yet." + [Search trains]

Error banner:  [!] Could not load results. [Retry]
Field error:   "Origin and destination must differ." (under field)
Auth expired:  "Your session expired. Log in to continue — your
                selection is saved." → /login
Seat conflict: "Seat 12 was just booked." + [Refresh availability]
500 error:     "Something went wrong. Please try again." [Retry]
```

---

## 6. Interaction and state rules

| ID | State | Trigger | UI behaviour | Trace |
| --- | --- | --- | --- | --- |
| UI-S01 | Search validation | Missing fields, same origin/destination, past date | Inline field errors + summary; no request sent | FR-17, AC-21 |
| UI-S02 | Search empty | `data: []` | Friendly empty state with two recovery actions | FR-17, AC-21 |
| UI-S03 | Loading list | Any GET in flight | Skeleton cards; `aria-busy="true"` on region | NFR-03 |
| UI-S04 | Loading action | Booking/cancel submit | Button in loading state; disable repeat submits | FR-09, FR-12 |
| UI-S05 | Seat conflict | `409 SEAT_CONFLICT` | Banner + refresh availability; selection cleared for taken seat | BR-09, ALT-07 |
| UI-S06 | Unauthenticated booking | Guest clicks Continue | Auth prompt dialog; preserve draft; resume after login | FR-16, ALT-04 |
| UI-S07 | Token expired | `401 AUTH_EXPIRED`/`AUTH_REVOKED` | Redirect to login with clear message; draft restored | FR-20, AC-24 |
| UI-S08 | Repeat cancel | `409 BOOKING_ALREADY_CANCELLED` | Non-blocking message; booking remains cancelled | FR-18, AC-22 |
| UI-S09 | Past-departure cancel | `409 DEPARTURE_PASSED` | Explain cancellation window; no change | BR-08, AC-12 |
| UI-S10 | Foreign/unknown booking | `404 NOT_FOUND` | Generic "Booking not available" (no existence leak) | AS-03 |
| UI-S11 | Server fault | `500 INTERNAL_ERROR` | Generic retry banner; never show raw error | AC-13, NFR-09 |

---

## 7. Reusable component inventory

| Component | Purpose | Key states | Accessibility notes |
| --- | --- | --- | --- |
| `AppHeader` | Brand + primary nav + auth actions | Guest / Passenger / mobile menu | Skip link target; `aria-current` on active nav |
| `AppFooter` | Timezone + fare notices | Static | Plain text, no icons required |
| `SearchForm` | Origin/destination/date entry | Default / validating / submitting | Labelled inputs; errors linked with `aria-describedby` |
| `StationSelect` | Choose seeded station code | Default / invalid | Native `<select>`; visible code + name |
| `JourneyDateInput` | Asia/Dhaka calendar date | Default / past date / invalid | Native date input + format hint; timezone note nearby |
| `TrainCard` | Search result summary | Default / loading skeleton | Heading per card; fare labelled informational |
| `ScheduleTimeline` | Ordered stops with times | Default / first/last stop | Ordered list; times in `<time>` with datetime value |
| `ClassTabs` | AC / NON_AC selection | Selected / unselected | Tab semantics or radio group; keyboard traversal |
| `SeatList` | Numbered seats | free / booked / selected / disabled | Booked state conveyed by text, not colour alone |
| `SelectionSummary` | Chosen train/date/class/seats/fare | Empty / 1–6 selected | `aria-live="polite"` on count/fare updates |
| `FareDisplay` | BDT fare + informational label | Default | Uses ৳, two decimals, tabular numerals |
| `BookingCard` | Row in My Bookings | confirmed / cancelled | Status text + badge; link to detail |
| `StatusBadge` | confirmed / cancelled | Two states | Text label always present |
| `ReferenceDisplay` | Human-readable reference + Copy | Default / copied | Copy button labelled; announce "Copied" |
| `AuthPromptDialog` | Login/register prompt mid-booking | Open / closing | Focus moves in; Escape closes; draft preserved |
| `ConfirmDialog` | Destructive cancel confirmation | Open / submitting | Clear consequence text; focus trapped |
| `AlertBanner` | Info / warning / error / success | Dismissible / sticky | `role="alert"` for errors, `status` for success |
| `FieldError` | Inline validation message | Hidden / shown | Linked to field; no colour-only signal |
| `EmptyState` | No results/bookings/seats | Variant per context | Heading + explanation + recovery action |
| `Skeleton` | Loading placeholder | List / card | `aria-hidden`, region marked busy |
| `LoadingButton` | Submit action | Idle / busy / disabled | `aria-busy`; prevents double submit |
| `NotFoundPage` / `ErrorPage` | P-10 / P-11 | Static | Clear route home |
| `TimezoneNote` | "Times in Asia/Dhaka" | Static | Repeated near date/time content |

**Icons (UI-04 confirmed):** no icon library. If icons are needed, use simple
locally maintained inline SVG or text; adding a dependency requires approval.

---

## 8. Basic design system — railway-inspired

### 8.1 Palette (provisional tokens — UI-06 confirmed)

| Token | Hex | Use |
| --- | --- | --- |
| `rail.navy` | `#0B2A4A` | Header, primary text on light surfaces, primary buttons |
| `rail.green` | `#1E7A5A` | Accent, success, focus ring, active nav |
| `rail.cream` | `#F7F4EC` | Page background, ticket-card surface |
| `rail.ink` | `#12212E` | Body text |
| `rail.muted` | `#5B6B77` | Secondary text |
| `rail.border` | `#D8DEE4` | Borders and dividers |
| `rail.amber` | `#B45309` | Warning banners |
| `rail.danger` | `#B42318` | Error banners and destructive actions |
| `rail.surface` | `#FFFFFF` | Cards, inputs, dialogs |

Contrast must be verified with real UI testing; target ≥4.5:1 for body text and
≥3:1 for large text/UI borders. Do not encode status with colour alone.

### 8.2 Typography and spacing
- Font: system UI stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`); no webfont dependency.
- Base 16px; headings 24/20/18px; line-height 1.5; body max-width ~70ch for prose.
- Times, fare amounts and references use tabular numerals.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48px. Border radius 8px for cards, 6px for inputs/buttons.
- Buttons: primary (navy), secondary (outline), danger (red); min touch target 44×44px.
- Focus ring: 2px `rail.green` with 2px offset on all interactive elements.
- Ticket-like treatment: dashed divider between journey details and fare on cards; no imagery required.

### 8.3 Responsive rules
- Mobile `<640px`: single column; header collapses to menu; table rows become cards; seat list one column; selection summary sticks to bottom.
- Tablet `640–1023px`: two-column search form; results cards full width; seat list two columns.
- Desktop `≥1024px`: max content width ~1120px; results list left + filter/summary right where relevant; seat list two columns.
- No horizontal scrolling; date and fare strings must wrap safely on small screens.

### 8.4 Accessibility rules
- Semantic landmarks: `header`, `nav`, `main`, `footer`; one `<h1>` per page; heading order preserved.
- Skip link to `#main`; visible on focus.
- Every input has a visible label; errors linked to their field and summarised at the top of the form.
- `aria-live` for validation summaries, selection updates and async results.
- Keyboard: all actions reachable by Tab/Enter; dialogs close with Escape; focus returns to trigger.
- `aria-current="page"` for active nav; `aria-busy` on loading regions.
- Status text always present ("Confirmed", "Cancelled", "Booked", "Free").
- Basic — not full WCAG — conformance is the v1 goal (NFR-05).

---

## 9. Traceability and flags

### 9.1 Requirement coverage
- FR-01…FR-20: account pages P-05/P-06; browsing P-01…P-04; booking P-04/P-07; management P-08/P-09; errors and states per §6.
- NFR-04/05: responsive and accessibility rules in §8.3/§8.4.
- AC-21: UI-S01/UI-S02. AC-24: UI-S07. AC-22/12: UI-S08/UI-S09.
- User flows J-01…J-04 and ALT-01…ALT-12 are represented in page paths and state rules.

### 9.2 Flags — resolved by owner 2026-12-01

| ID | Decision |
| --- | --- |
| UI-01 | **Confirmed route:** `/trains/[trainNumber]/seats` for seat selection. |
| UI-02 | **Confirmed:** keep confirmed/cancelled count cards as UI-only convenience (no new PRD requirement). |
| UI-03 | **Confirmed:** the copy in §5.8/§6 is the approved wording for those states. |
| UI-04 | **Confirmed:** no icon library; local inline SVG or text only. |
| UI-05 | **Confirmed:** operator/admin screens remain FUTURE placeholders; permissions still undefined. |
| UI-06 | **Confirmed:** palette is provisional until contrast testing. |
| UI-07 | **Confirmed:** keep the FR-05/FR-06 minimum fields; no speculative fields. |

**No flags remain open in this plan.** Other documents still carry their own
open items (UD-07 product-level; F-10/F-17 behaviour-level in `user-flows.md`).

## 10. Approval

Approved by the owner on 2026-12-01 as **FINAL v1.0**. No frontend code has been
written; all UI-01…UI-07 flags are resolved as recorded in §9.2.
