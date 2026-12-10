# Payment page — UI-only scope amendment

> **Status: Accepted scope amendment (2026-12-06); aggregation endpoint fixed
> (2026-12-09).** Governing: `../AGENTS.md`
> §1/§9 (payments are out of v1), `client/AGENTS.md`, `booking-client-wiring.md`,
> `booking-detail-api.md`, `ui-ux-plan.md` P-07.

## 1. Why this document exists

`AGENTS.md` §1 excludes payment processing (real **or simulated**) from v1, and
`database-design.md` §9 allows no payment fields or statuses. The owner has
approved a **UI-only payment page**: it shows the saved booking and a **Pay Now**
button, but performs no charge, no status change and no payment-record write.
This is a written scope note for those two screens, not a decision to add
payments to v1. Any real gateway, simulated success, webhook or refund needs a
PRD amendment and a new ADR first.

## 2. User flow

1. The booking form saves the booking and navigates to
   `/payment/{reference}` using the returned `reference`.
2. The payment page is a Server Component. It checks the session, forwards the
   session cookie to `GET /api/v1/bookings/{reference}`, and renders the booking
   for review. It never trusts booking data from the URL beyond the reference.
3. Missing session → redirect to login with `returnTo`. Unknown/foreign
   reference → "Booking not found" (the API returns `404` for both).
4. The review card shows reference, train, journey date, class, seats and
   `status: unpaid`, plus a clear note that passenger details were not saved.
5. **Pay Now** is a Client Component. Clicking it calls the **existing stub**
   `GET /api/v1/payments/init` and shows the returned gateway URL as a link.
   Nothing is refactored on the server, no charge is made and no status changes.

## 3. Data flow and security

- The server-side `fetch` must forward the `cookie` header from
  `next/headers`; server-side fetches do not automatically include the browser's
  cookie (same pattern as `client/lib/server-auth.ts`).
- Ownership is enforced by the API's `{ reference, ownerId }` lookup, not by
  hiding anything in the UI.
- No `status`, `ownerId`, price or payment result is accepted from the browser.

## 4. Files

1. This spec, `docs/README.md`, and an amendment to `booking-client-wiring.md`.
2. `client/api/bookings.ts` — add a server-side `loadBooking(reference, cookie)`
   using the detail endpoint and the existing response parser.
3. `client/components/site/booking-form.tsx` — replace the success card with a
   `router.push` to `/payment/{reference}`.
4. New `client/app/payment/[reference]/page.tsx` (Server Component) and
   `pay-now-button.tsx` (Client Component).
5. Tests: booking form expects the navigation; payment page renders review data,
   handles "not found", and the Pay Now click calls the init endpoint.

### 2026-12-07 amendment — Pay Now init call

- `client/api/payments.ts` calls **POST** `/api/v1/payments/init` with
  `credentials: "include"`, a JSON body and validates the `{ url }` response.
- `pay-now-button.tsx` receives `{ reference, trainNumber, journeyDate, class,
  seatNumbers }` from the booking detail response and sends them as the body.
  It shows a pending state, then a "Continue to payment" link or a readable
  error. An automatic redirect is deliberately not used; changing that is a
  separate decision.
- The server reads `req.body` and writes one structured JSON log line with the
  received fields (no `console.log`, per `AGENTS.md` §3.5). The Origin check
  applies to this POST.
- **2026-12-07 amendment:** the `reference` in the body is the public booking id.
  `payments.service.ts` loads that booking with an owner check, reads the train's
  `classes[].fareBdtMinor` for the booking's class, and derives
  `total_amount = fareBdtMinor × seat count ÷ 100` (taka, 2 decimals). No price
  from the client is trusted. Each call gets a fresh
  `tran_id = <booking reference>-<8 hex chars>`.
- **2026-12-07 callback amendment:** the `/success` POST validates with
  SSLCommerz; on `VALID`/`VALIDATED` it extracts the reference from `tran_id`,
  sets the **single** `bookings.status = "paid"` and redirects to the client
  success page. Any other outcome redirects to the client failure page. No
  `payments` document or refund is added.
- `POST /api/v1/payments/ipn` is the server-to-server SSLCommerz notification.
  It shares the same `confirmPayment()` logic as the browser callback, answers
  `200` so the provider stops retrying, and writes no client redirect.
- The remaining SSLCommerz fields are still hard-coded demo data. There is no
  separate payment status field.

### Static result pages (2026-12-07)

Three static Server Components exist under `app/payment/` so the payment flow
has simple destinations: `success` ("Payment successful"), `failure`
("Payment failed") and `cancel` ("Payment cancelled"). They fetch nothing and
change no state; each just shows a short message and a link back into the app.
They are not yet linked from the Pay Now button and do not claim that money was
charged — no real payment exists in v1. Static segments take precedence over
`app/payment/[reference]/page.tsx`, so these URLs resolve correctly.

No new dependency. The only state change is `bookings.status → "paid"` after
validation.

### Staff payment aggregation endpoint (fix 2026-12-09)

`GET /api/v1/payments/agg` is a staff-only read over the `bookings` collection:

- It matches `status: "paid"` — the value written by `markBookingPaid()` when
  SSLCommerz validation succeeds. The earlier `status: "succeeded"` match
  returned an empty array because `"succeeded"` is a `PaymentStatus` value for
  a `payments` collection that this scope never writes.
- It projects `status` and `seatCount` (the `$size` of `seatNumbers`).
  `quantity` was never a bookings field.
- An operator or admin session is required: guest → `401`, other roles →
  `403`. The response is `{ data: [...], meta: { count, requestId } }`, not a
  bare array.
- Still no payment records, no amounts and no aggregation over other
  collections.
- Verification (2026-12-09): 11 payments tests pass — correct pipeline,
  `seatCount`, empty result, `401` and `403`; full server suite 71 tests pass;
  `typecheck` and `build` are clean.

## 5. Deferred to a separate, approved operation

Real or simulated payment amounts, payment records, idempotency, provider
callbacks, booking list/detail screens on the client, and preserving form data
across an expired session.
