# My bookings page — UI-only spec

> **Status: Implemented (2026-12-08).** Governing: `../AGENTS.md` §1/§4/§7/§9,
> `../client/AGENTS.md`, `ui-ux-plan.md` P-08, `role-based-dashboard.md` (ADR-012).

## 1. Why this document exists

The site header links signed-in users to `/bookings`
(`client/components/site-header.tsx`), and the payment-success page now links
there too. This spec records that empty passenger page. It is a UI shell only:
**no booking data is loaded** — data loading will be added by the owner later.

## 2. Route and access

| Route | Passenger | Operator | Admin | Content |
| --- | --- | --- | --- | --- |
| `/bookings` | Yes | No | No | Empty "My bookings" page. |

- It is a standalone page under `client/app/bookings/`, **not** inside
  `/dashboard/*`. The UI plan calls this screen the passenger dashboard (P-08);
  the staff dashboard area and its sidebar are unchanged.
- Access is checked server-side with `requireRole(["passenger"])` from
  `client/lib/server-auth.ts` — the same helper the dashboard layout uses.
  No session → `/login`; a signed-in non-passenger → `/unauthorized`.
  A hidden link is not access control.
- Known consequence: the header currently shows "My Bookings" to every
  signed-in role. Staff who click it will reach `/unauthorized`. Changing the
  header's link list is out of scope here.

## 3. Page content for this step

A Server Component that renders only:

- a heading: "My bookings";
- one empty-state sentence: "No bookings yet. Find a train to get started.";
- one link: "Search trains" → `/` (the same target as the passenger overview
  card in `client/app/dashboard/page.tsx`).

No API client call, no `fetch`, no list/table, no status badge, no loading
state and no cancel action. Styling uses existing Tailwind tokens and existing
UI components where they fit. No new dependency and no inline `style` objects.

## 4. Payment-success link (implemented 2026-12-08)

`client/app/payment/success/page.tsx` has a "View my bookings" link to
`/bookings` alongside the existing "Search another train" link. Its RTL test
in `client/app/payment/result-pages.test.tsx` checks both links. This follows
the P-07 design prompt in `design/stitch-prompts.md`. The link was added in a
separate operation after the page existed.

## 5. Out of scope

- Data loading (`GET /api/v1/bookings`), booking counts, filters, the booking
  list itself, and the detail/cancel screen (P-09).
- Changes to the staff dashboard sidebar, `lib/role-destination.ts`, or the
  header link list.
- Payment changes, new endpoints, schema changes and new dependencies.

## 6. Verification (2026-12-08)

- `docs/README.md` links to this document.
- This spec does not contradict `ui-ux-plan.md` P-08 or
  `role-based-dashboard.md`.
- The RTL test checks the heading, the empty state, the "Search trains"
  link, the cookie forwarding, the rendered table with each booking's fields,
  and the error state and its log line; the payment-success test checks the
  "View my bookings" link.
- In `client/`, `typecheck`, the full `test` run (22 files, 86 tests) and
  `build` pass. `/bookings` is a dynamic route because its guard reads
  cookies.

## 7. Data loading (implemented 2026-12-08)

The page fetches the signed-in passenger's bookings from
`GET /api/v1/bookings` (`booking-list-api.md`), using `loadBookings` in
`client/api/bookings.ts` with the cookie forwarded from `next/headers`.
Ownership stays server-side; nothing is trusted from the browser.

For that earlier learning step the result was only **logged**, not rendered
(superseded by §8): the Server Component wrote one structured JSON line via
`process.stderr.write`
(no `console.log`, nothing logged in the browser or in committed client
state). The empty-state UI from §3 stayed in place until §8 was implemented.

## 8. Displaying the bookings (implemented 2026-12-08)

This section supersedes the log-only behaviour in §7. The page renders the
bookings returned by `loadBookings` directly from the server result:

- a simple table with columns **Reference**, **Train**, **Journey date**,
  **Class**, **Seats** and **Status**; no Action column yet;
- status is shown as its word (`unpaid`, `paid`, `cancelled`) plus a colour,
  never colour alone; the API's values are used as-is;
- the empty-state sentence from §3 appears only when `count === 0`;
- when `loadBookings` fails, show a short readable error instead of claiming
  there are no bookings; the "Search trains" link stays available in both
  cases;
- newest first is inherited from the API sort; do not re-sort in the UI.

The structured log of booking data was a temporary learning aid and has been
**removed**. An error line without booking data remains for debugging. No
detail/cancel links, counts, filters, pagination, new components or new
dependencies were added — those remain out of scope (P-09 and the optional
P-08 counts).
