# Google Stitch Prompt Workbook — Railway Express Tickets (v1)

> **Purpose:** paste-ready prompts for designing the v1 screens in Google Stitch
> (AI-native design canvas, 2026). This replaces the generic design-assistant
> workbook `design-prompts.md` for Stitch use; that file remains as the
> rationale/critique reference. This is a **supporting document, not a decision
> record** — no requirement, route or token is changed here.
> **Sources:** `DESIGN.md` in this folder (importable design system),
> `../ui-ux-plan.md` (FINAL §2/§3/§8), `../api-specification.md` (API-T01/T02,
> API-S01, API-B01…B04, API-A01/A02), `../user-flows.md`, `../PRD.md`,
> `../AGENTS.md`.

## Setup (do this once)

1. Create a new Stitch project. Import `docs/design/DESIGN.md` as the design
   system (Stitch supports DESIGN.md import/export) and attach
   `docs/ui-ux-plan.md` as canvas context.
2. Set the canvas to **desktop web 1440px**; produce a **390px mobile variant**
   of every screen after the desktop version is approved.
3. Use the Agent manager to explore up to three directions for the home page
   only, then converge on one. Do not explore more than three — this is a docs
   constraint, not a Stitch setting.
4. Optionally attach a reference image of a real railway departure board or
   paper ticket stub as *inspiration only*. Do not copy branding or scraped
   assets.

### Guardrails inherited by every prompt below

> Use only the imported DESIGN.md tokens: navy `#0B2A4A`, green `#1E7A5A`,
> cream `#F7F4EC`, ink `#12212E`, muted `#5B6B77`, border `#D8DEE4`, amber
> `#B45309`, danger `#B42318`, white; system UI font stack only. Sentence-case
> plain-English copy. Journey dates are calendar dates in Asia/Dhaka; show the
> "All times in Asia/Dhaka (UTC+06:00)" and "Fares in BDT, informational only —
> no payment is taken" notices. Guest can browse without an account. No
> payment, checkout, invoice, QR/PDF, admin/operator screens, waitlist, visual
> seat map, notifications or new font/icon library. Do not output source code —
> produce the screen design only.

---

## Prompt 0 — Project brief (paste as project context first)

```
Design a web UI for a Bangladeshi intercity railway ticket booking service, v1
local demo. Business objective: let a guest find a train and see available
seats, and let a registered passenger book and manage their own tickets without
confusion. The user should feel they are at a well-run station counter: calm,
legible, trustworthy, never rushed into payment.

Visual inspiration: station departure boards, route timelines and paper ticket
stubs — use these as vernacular, not as literal decoration. One memorable
element should carry the identity; keep everything else quiet. Follow the
imported DESIGN.md exactly. Do not generate operator/admin screens, payment
flows or code. Read ../ui-ux-plan.md §1–§3 for the approved page inventory and
navigation.
```

---

## Prompt 1 — P-01 Home + search (`/`)

```
Design the desktop home screen (P-01). Goal: a guest enters origin, destination
and journey date and can search without an account. Feel: arriving at a clearly
signed station counter.

Layout: left-aligned content, one restrained hero moment at most; a single
search panel with three labelled fields (From, To, Journey date) and one primary
"Find trains" button. Journey date is a calendar date YYYY-MM-DD with a helper
note "Times shown in Asia/Dhaka". Show the footer notices.

Include the validation state (missing origin/destination, past date) with
field-level messages in sentence case. Do not add a large headline-with-stat
block unless it is the single deliberate identity element. No payment language,
no code.
```

---

## Prompt 2 — P-02 Search results (`/search`)

```
Design the desktop search results screen (P-02) for GET /api/trains. Goal:
compare trains quickly and choose one to inspect. Feel: a departure board you
can actually read.

Layout: compact result header showing the searched route and date, then a list
of train cards (not a uniform card grid). Each card: train number and name,
origin/destination local HH:mm times, duration, class, fare "৳1,250.00" labelled
"Fare (informational)", and one "View schedule" action. Use dividers and the
rail.border token for scanning.

Design three states on the canvas: populated results, empty result ("No trains
for this route on this date. Try another date.") and loading skeleton. Keep the
Asia/Dhaka and no-payment notices in the footer. No checkout or booking button
here. No code.
```

---

## Prompt 3 — P-03 Train detail and schedule (`/trains/[trainNumber]`)

```
Design the desktop train detail screen (P-03) for GET /api/trains/{trainNumber}.
Goal: confirm this is the right journey and see every stop in order. Feel: a
printed timetable, not a generic card stack.

Layout: journey summary at top (route, date, local departure/arrival, fare
notice), then an ordered stops timeline with station names, local HH:mm times,
day offset if any, and a visible "All times in Asia/Dhaka (UTC+06:00)" note.
Numbered markers are appropriate here because the stops are a real sequence.
Add a neutral "Train not found" state and a past-departure notice. Continue to
seat selection is the primary action. No code.
```

---

## Prompt 4 — P-04 Seat selection (`/trains/[trainNumber]/seats`)

```
Design the desktop seat selection screen (P-04) for the availability API.
Goal: choose 1–6 numbered seats and understand the total fare before being
asked to log in. Feel: choosing a counter seat, not picking from a visual map.

Layout: journey recap; a plain numbered seat list or grid with free/booked
status written in words as well as colour; a selection summary showing chosen
seat numbers and the informational BDT total; and a primary action that prompts
login/register when the visitor is a guest ("Log in to book these seats").

Design these states: none selected, six selected (limit reached), booking error
409 ("That seat was just taken. Choose another seat."), and expired session
401 redirect notice with the selection preserved. No visual seat map, no seat
holds, no payment step. No code.
```

---

## Prompt 5 — P-05 Login (`/login`)

```
Design the desktop login screen (P-05). Goal: sign in and return to the seats
already chosen. Feel: brief, human, non-intimidating.

Layout: one focused form with Email and Password fields, a primary "Log in"
button, a link to Register, and a small notice "Your seat selection is saved
and will be waiting for you." Use one generic error message for both bad-email
and bad-password cases: "Email or password is incorrect." Show validation and
error states. No "Submit", no ALL-CAPS labels, no token storage UI, no code.
```

---

## Prompt 6 — P-06 Register (`/register`)

```
Design the desktop registration screen (P-06). Goal: create an account and
return to the chosen seats. Same visual language as login.

Layout: Name, Email and Password fields; helper text "At least 8 characters";
primary "Create account" button; link back to Login; same seat-selection
preservation notice. Show validation states (short password, invalid email,
email already in use) with field-level messages in sentence case. No marketing
sections, no payment details. No code.
```

---

## Prompt 7 — P-07 Booking confirmation (`/booking/confirmation/[reference]`)

```
Design the desktop booking confirmation screen (P-07). Goal: prove the booking
exists and make the reference easy to copy. Feel: a ticket stub, calm and final.

Layout: one ticket-card surface where the reference RTB-20261210-ABC123 is the
focal element, with journey date, route, train, seat numbers and "Fare
(informational)" below it. Include a visible "No payment was taken" note and a
"View my bookings" action. Make the reference visually distinct without turning
the page into an invoice or receipt. No QR, PDF, download or print affordance
that needs a new dependency. No code.
```

---

## Prompt 8 — P-08 Passenger dashboard (`/bookings`)

```
Design the desktop "My bookings" screen (P-08). Goal: find a past or upcoming
booking. Feel: a tidy personal counter file, not a SaaS analytics dashboard.

Layout: page heading "My bookings"; a list of owned bookings with reference,
route, journey date, seat count and a clear status shown in words (Confirmed /
Cancelled), newest first; each item links to its detail. Include an empty state
("No bookings yet. Find a train to get started.") and a loading state. The
header uses the passenger navigation (Search, My Bookings, account menu with
Log out). No other passenger's bookings, no admin view. No code.
```

---

## Prompt 9 — P-09 Booking detail and cancel (`/bookings/[reference]`)

```
Design the desktop booking detail screen (P-09). Goal: review a booking and
cancel the whole booking only. Feel: clear and deliberate about a destructive
action.

Layout: booking summary (reference, journey, seats, informational fare, status)
plus an empty-state-equivalent view for an already cancelled booking ("This
booking was cancelled."). A "Cancel booking" button opens a confirmation dialog
that names the booking and explains the action; confirm and keep-cancel
buttons. Design states: confirm dialog open, after successful cancellation,
repeat cancellation, and past-departure cancellation not allowed. Ownership
masking is a neutral "Booking not found" state — never reveal that another
passenger owns it. Whole-booking cancellation only. No code.
```

---

## Prompt 10 — P-10/P-11 Not found and generic error

```
Design two small desktop screens: /404 ("Page not found", with a route back to
search) and /error ("Something went wrong. Try again."). Goal: recover without
confusion. Use the same shell and notices as other screens, plain language, no
apologies, no error codes, no stack traces, no DB details. One action each. No
code.
```

---

## Prompt 11 — Stitch together the clickable prototype

```
Using the screens already on the canvas, create the v1 prototype flow and press
Play: Home → Search results → Train detail → Seat selection → Login or Register
→ back to Seat selection with seats retained → Booking confirmation → My
bookings → Booking detail → Cancel dialog → Cancelled state. Add branches:
seat conflict returns to Seat selection with an explanatory notice; 401/session
expiry returns to Login with the selection retained; empty search returns to
Home search. Do not invent screens outside P-01…P-11. Do not generate code.
```

---

## Prompt 12 — Critique and refine (use Stitch's critique/voice feature)

```
Critique the current design against ../ui-ux-plan.md §1 (UI principles), §8
(design system) and the imported DESIGN.md. Identify anything that reads as a
generic generated default: scattered fade-and-slide entrances, hover transitions
on every card, decorative gradients, ALL-CAPS eyebrows, middle-dot meta
strings, monospace data labels, identical rounded cards for every section, or
an unnecessary accent word in a headline. Propose at most three concrete
changes, explain each in one line, then apply only those consistent with
DESIGN.md. Remove one accessory if the page is over-decorated. Keep the single
deliberate hero moment. No code, no new colours or fonts.
```

---

## Prompt 13 — Export hand-off (do not import generated code yet)

```
Export the final screens and note the mapping for implementation: page ID →
client route → API client module (../api/... per-feature modules) → roadmap task
T-34…T-42 → RTL behaviour test. Keep the export as design reference only. Do not
write code into the repository: implementation starts only after owner approval,
T-01/T-02 are complete, and AGENTS.md §3.4/§3.5 conventions are applied (Tailwind
utilities, small colocated components, "use client" for browser state, no new
dependencies).
```

---

## Closure checklist

- [ ] `DESIGN.md` imported into the Stitch project before any screen was generated.
- [ ] Three home-page directions explored and converged to one.
- [ ] Desktop and 390px mobile variants exist for P-01…P-11.
- [ ] Loading/empty/error/conflict/401 states visible on the relevant screens.
- [ ] Prototype flow played end to end, including branches.
- [ ] Critique applied; no generic defaults remain.
- [ ] No operator/admin/payment screen, no new dependency, no code copied into the repo.
- [ ] Contract cross-checked with `../api-specification.md` and `../ui-ux-plan.md` before T-34.
