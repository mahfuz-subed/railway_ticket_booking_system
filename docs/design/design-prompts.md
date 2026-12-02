# Step-by-Step Design Prompts — Railway Express Tickets (v1)

> **Purpose:** a copy/paste workbook of prompts for an AI design assistant or
> design lead. Work through them in order; each step builds on the previous
> output. This is a **supporting document, not a decision record**: it does not
> change requirements, routes, tokens or architecture.
> **Using Google Stitch?** Use `stitch-prompts.md` (with `DESIGN.md`) instead —
> this workbook is the rationale/critique reference.
> **Sources of truth (read before starting):** `../AGENTS.md`, `../PRD.md`,
> `../ui-ux-plan.md` (FINAL), `../user-flows.md`, `../api-specification.md`,
> `../security-and-risk-analysis.md`, `../adr/ADR-006-date-and-time-representation.md`
> and `../development-roadmap.md` (T-34…T-42).

## How to use

1. Run one prompt at a time. Paste its output into the next prompt as context.
2. Every prompt must consult the cited document sections. If the docs conflict,
   **stop and ask the owner** — do not decide silently.
3. Expected outputs are design notes, token tables, ASCII wireframes, component
   lists, state matrices and copy samples. **Do not generate application code,
   install packages or introduce dependencies** at any step.
4. The approved visual identity in `ui-ux-plan.md` §8 is fixed. Pursue
   distinctiveness *within* those constraints, not by replacing them.
5. v1 scope only: Guest and Passenger screens. Operator/admin screens are
   Phase 4 concepts and must not appear in any design output.

---

## Step 1 — Orient and constrain the brief

**Prompt**

> Read `AGENTS.md` §1–§3, `PRD.md` (FR-01…FR-20, BR-01…BR-20), and
> `ui-ux-plan.md` §1–§2. Summarise, in under 300 words: who the users are, the
> single primary job the UI must help them do, the v1 page inventory (P-01…P-11),
> and every feature explicitly out of scope. List the source section for each
> claim. End with a checklist of constraints a designer must not violate.
> Do not propose any new screen or feature.

**Acceptance check:** no payment, admin, operator, waitlist, visual seat map or
mobile-app concept appears; all 11 v1 pages are listed with their routes.

---

## Step 2 — Establish a specific design point of view

**Prompt**

> Using the summary from Step 1, propose a distinct visual direction for a
> Bangladeshi intercity rail booking experience. Ground it in the subject
> matter's own vernacular — station departure boards, paper ticket stubs,
> route timelines — not in generic SaaS conventions. Return: (a) one sentence
> naming the point of view, (b) 3 concrete visual motifs with where each is
> used, (c) one "memorable element" that should carry the identity, and (d) the
> three generic defaults you will actively avoid. Keep the approved palette
> (`ui-ux-plan.md` §8.1) unchanged; do not select webfonts or add libraries.

**Acceptance check:** the direction is specific to rail travel; it names one
focal element and avoids "warm cream + serif + terracotta", "near-black +
acid accent", identical rounded cards with soft grey shadows, ALL-CAPS
eyebrows, and arrow-suffixed links unless the brief truly warrants them.

---

## Step 3 — Audit the token system against the brief

**Prompt**

> Read `ui-ux-plan.md` §8.1–§8.4 and `tailwind.config.ts`. Produce a token sheet:
> the nine `rail.*` colours with hex values and approved role, a type scale
> using only the system UI stack, spacing/radius/focus-ring rules, and a
> contrast verdict for text on `rail.navy`, `rail.green` and `rail.cream`.
> Flag any token that fails WCAG AA for its stated role, and propose the
> smallest in-palette adjustment (darker/lighter variant of the same token) —
> never a new brand colour. State explicitly which decisions are fixed.

**Acceptance check:** no new font, colour family or CSS framework is proposed;
focus ring is 2px `rail.green` with 2px offset; "All times in Asia/Dhaka" and
the BDT notice remain part of the system.

---

## Step 4 — Information architecture and navigation

**Prompt**

> Using `ui-ux-plan.md` §2 and §3, draw an ASCII sitemap for v1 showing P-01…
> P-11, the guest/passenger navigation states, the login/register return path
> that preserves seat selection (FR-16), and the footer notices. Mark every
> future Phase 4 route as excluded. Note where protected pages redirect on
> 401/expired sessions (FR-20, AC-24). Return a one-page navigation spec plus
> a list of ambiguous transitions to ask the owner about.

**Acceptance check:** `/operator` and `/admin` are absent; the auth return path
returns to seat selection, not the dashboard; footer carries Asia/Dhaka and
"no payment is taken" notices.

---

## Step 5 — Shared application shell

**Prompt**

> Design the global header/footer shell described in `ui-ux-plan.md` §3:
> brand mark, guest nav, passenger nav with account menu, mobile hamburger
> under 640px, `aria-current` on the active item, and visible keyboard focus.
> Deliver an ASCII wireframe for desktop and mobile, a component list, and a
> short note on what makes this shell recognisably *this* railway product.
> Use only Tailwind utility classes in the eventual implementation; no new
> UI component library.

**Acceptance check:** shell is quiet and disciplined so the Step 2 memorable
element can carry the identity; mobile menu exposes the same items.

---

## Step 6 — P-01 Home and search (the entry point)

**Prompt**

> Design the home page (`/`, P-01): origin, destination and journey date
> fields, guest-first access, validation feedback, and the Asia/Dhaka date
> note. Choose deliberately how the hero should work — a live search form,
> a route-inspired treatment or another treatment grounded in Step 2 — and
> explain why a large headline-with-stat-block default was rejected or used.
> Return: ASCII wireframe, field labels and helper text, validation messages,
> and the single orchestrated load-time motion if any. Reference FR-04,
> FR-17 and AC-21.

**Acceptance check:** form is usable without an account; dates are calendar
dates (`YYYY-MM-DD`, no UTC conversion); no payment language appears.

---

## Step 7 — P-02 Search results

**Prompt**

> Design `/search` (P-02) for `GET /api/trains` results (API-T01). Show trains,
> local departure/arrival times, duration and informational BDT fares
> (integer paisa formatted to ৳ with two decimals). Design the empty state as
> an invitation to change the search, plus loading and error states. Return:
> wireframe, train-card anatomy, copy for empty/loading/error, and a state
> matrix. Reference FR-05, FR-17, FR-19, AC-04, AC-21 and ADR-006.

**Acceptance check:** fares are labelled informational (no checkout); every
time display carries the Asia/Dhaka note; empty result is `200 data: []`, not
an error.

---

## Step 8 — P-03 Train detail and schedule

**Prompt**

> Design `/trains/[trainNumber]` (P-03) for API-T02: an ordered stops timeline
> with local `HH:mm` times, station names and the origin-stop departure
> cutoff notice. Decide whether numbered markers are honest here (a schedule
> *is* a sequence) and style the timeline as a real railway itinerary rather
> than a generic card stack. Return: wireframe, timeline component spec,
> loading/404 copy and copy for a past-departure journey. Reference FR-06,
> AC-05 and ADR-006.

**Acceptance check:** stops are ordered; no UTC conversion; 404 is a neutral
"train not found", never a database detail.

---

## Step 9 — P-04 Seat selection and the auth gate

**Prompt**

> Design `/trains/[trainNumber]/seats` (P-04) for API-S01/API-B01: a numbered
> seat list with free/booked status, selection of 1–6 seats, live BDT fare
> summary, and the login/register prompt that preserves the selection. Design
> the `409 SEAT_CONFLICT` state as clear direction ("that seat was just taken
> — choose another"), not an apology. No visual seat map, no holds and no
> payment step. Return: wireframe, seat-picker component spec, selection
> state machine, conflict/expired-session copy. Reference FR-07/08/16/19,
> BR-02/13, AC-06/07/20/24 and ADR-004.

**Acceptance check:** selection is a plain numbered list; max six seats is
enforced in the UI copy and behavior; auth is requested only at commitment.

---

## Step 10 — P-05/P-06 Login and register with draft preservation

**Prompt**

> Design `/login` and `/register` (P-05/P-06) for API-A01/A02: minimal forms,
> generic credential errors (no email enumeration), password rule "at least 8
> characters", and a visible indication that the chosen seats are being kept
> and will be restored after success. Write all copy in plain, sentence-case
> language — no "Submit", no ALL-CAPS labels, no arrows appended to buttons.
> Return: wireframes, field/error copy, and the success redirect behaviour.
> Reference FR-01/02/16, AC-01/02/03/20, ADR-003.

**Acceptance check:** the same generic "email or password is incorrect"
message covers both failure cases; draft preservation is explicit; no token
is stored in browser JavaScript.

---

## Step 11 — P-07 Booking confirmation

**Prompt**

> Design `/booking/confirmation/[reference]` (P-07): booking reference
> `RTB-YYYYMMDD-XXXXXX`, journey details, selected seats, informational fare.
> Make the reference the focal element without turning the page into a
> receipt or invoice; state plainly that no payment was taken. Return:
> wireframe, reference typography treatment, copy, and print/share
> affordances **only** if they add no new dependency. Reference FR-15, FR-19,
> AC-17/23 and ADR-007.

**Acceptance check:** no payment, QR code, PDF or invoice concept; reference
format matches ADR-007 exactly.

---

## Step 12 — P-08/P-09 Dashboard, detail and cancellation

**Prompt**

> Design `/bookings` (P-08) and `/bookings/[reference]` (P-09) for API-B02…
> API-B04: own bookings only, detail view, whole-booking cancellation with a
> confirmation dialog, graceful repeat cancellation ("already cancelled") and
> past-departure handling. Design ownership masking as a neutral not-found
> state, never as "someone else's booking". Return: wireframes, dialog spec,
> state matrix and copy for every cancel outcome. Reference FR-10/11/12/18,
> AC-10/11/12/22, ST-02/07.

**Acceptance check:** no button or URL exposes another passenger's booking;
the UI does not attempt to justify ownership rules to the user; cancellation
is whole-booking only.

---

## Step 13 — States, failure and copy pass

**Prompt**

> Using `user-flows.md` failure states and `api-specification.md` §2.3, produce
> a single copy deck for all v1 states: loading, empty, validation (422 with
> field-level messages), 401 expiry mid-booking, 403 CSRF rejection,
> 409 seat conflict, 404 masked resource, 429 rate limit, 500 generic error,
> offline and repeat cancellation. Write from the user's perspective, active
> voice, sentence case, plain verbs; errors state what happened and the next
> action without apologising or blaming. Return a table: state → headline →
> body → action label → where shown. Reference FR-13/17/18/20, AC-13/21/24.

**Acceptance check:** no stack traces, DB details or internal codes leak into
copy; action labels stay consistent across the whole flow; empty states invite
action.

---

## Step 14 — Responsive and accessibility audit

**Prompt**

> Audit the outputs of Steps 5–13 against `ui-ux-plan.md` §8.3–§8.4 and NFR-05.
> Report: 640px and 768px breakpoints, touch-target sizes, keyboard path
> through search → seat selection → booking, focus order in dialogs, contrast
> findings from Step 3, reduced-motion behaviour, and where colour is the only
> carrier of meaning (free vs booked seats). Return a prioritised fix list with
> the section and component each fix affects.

**Acceptance check:** seat status is not colour-only; all interactive elements
are keyboard reachable; no fix requires a new dependency.

---

## Step 15 — Motion restraint and self-critique

**Prompt**

> Review the whole design so far. Identify anything that reads as a generic
> generated default: scattered fade-and-slide entrances, hover transitions on
> every card, decorative gradients, middle-dot meta strings, monospace data
> labels, or tracked-out caps labels. Remove all but the single deliberate
> moment chosen in Step 2, and explain each removal in one line. Also name one
> element you simplified ("remove one accessory") and confirm the design still
> communicates a railway journey. Return the revised motion/principles note.

**Acceptance check:** at most one non-user-triggered motion; motion reacting to
user action is retained; the memo is short and concrete.

---

## Step 16 — Implementation hand-off

**Prompt**

> Map the approved design to roadmap tasks T-34…T-42. Return a table:
> page/component → task ID → API client module → RTL behaviour test → done
> criteria. Add a constraints section: Tailwind utilities only (no inline
> styles for values Tailwind can express), components colocated with routes or
> features, API calls in per-feature modules not in JSX, Client Components
> marked `"use client"`, no new dependencies without owner approval, no app
> code or install before T-01/T-02 are approved. Reference `AGENTS.md` §3.4,
> §3.5, §7 and `development-roadmap.md` §4.

**Acceptance check:** no new package appears; each page maps to an existing
task and test; the output is a plan, not code.

---

## Closure checklist

- [ ] All 16 prompts completed in order, outputs carried forward.
- [ ] No approved decision changed; conflicts escalated, not resolved locally.
- [ ] No dependency added, no install performed, no application code written.
- [ ] Future-phase screens remain excluded.
- [ ] Step 16 hand-off reviewed against `implementation-backlog.md` before T-34 begins.
