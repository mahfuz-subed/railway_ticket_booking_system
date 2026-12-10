# Booking form → save API wiring

> **Status: Accepted 2026-12-06.** Governing: `../AGENTS.md`, `client/AGENTS.md`,
> `booking-unpaid-api.md`, `api-specification.md` API-B01, `ui-ux-plan.md` P-04/P-05.
> Installed Next.js guides read: Server and Client Components, client-side data
> fetching, mutating data (`client/node_modules/next/dist/docs/`).

## 1. Scope

Call the existing backend-only `POST /api/v1/bookings` from the booking form.
This is one small slice of the passenger booking flow: **no availability fetch,
no seat picker, no list/detail/cancel screens, no payment processing.** A
successful save now redirects to the UI-only payment review page
(`payment-page-plan.md`, 2026-12-06).

## 2. User flow

1. Passenger fills the form (passenger details, journey date, class, seat count).
2. **Review booking** keeps the existing local preview; it does not call the API.
3. **Save booking** sends one POST and shows a pending state.
4. On success, navigate to `/payment/{reference}` using the returned `reference`.
5. On failure, show a readable error and keep the form values for retry.

## 3. Owner decisions (2026-12-06)

- **Seat numbers:** the API requires explicit `seatNumbers`, but the form only
  asks for a count and the availability endpoint is still a stub. The client
  generates `["1", "2", … "N"]` from the count and sends those. This is a
  temporary shortcut: real seat selection must replace it when availability is
  implemented, otherwise a generated number can collide with a real reservation.
  The form states plainly that seats are auto-numbered and availability is not
  checked yet.
- **Passenger details:** name/email/phone stay in the form and in the preview,
  but are labelled "not saved yet". They are not sent: the API deliberately
  ignores unknown fields and the booking document has no passenger fields.
  Storing them needs a separate API/data-model operation.
- **401:** show a clear "session expired" message with a link back to login.
  Full draft preservation is deferred to the later auth-flow operation.

## 4. Request shape

Sent from `client/api/bookings.ts` with `credentials: "include"` and a JSON
content type. The browser supplies the cross-origin `Origin` header itself, so
the server's CSRF check is satisfied.

```json
{
  "trainNumber": "T101",
  "journeyDate": "2026-12-10",
  "class": "AC",
  "seatNumbers": ["1", "2"]
}
```

No `status`, `ownerId`, `reference` or passenger fields are sent. The client
validates the response shape before rendering it. It also checks the train
number and date formats locally before sending, normalizes them, and includes
the server's failing field names in any `422` error message so the problem is
visible without DevTools (amended 2026-12-07). A train number may be `T101` or
a legacy numeric-only number such as `701`; both client and server accept both
forms.

## 5. Files

1. This spec, `docs/README.md` index entry and a note in `booking-unpaid-api.md`.
2. New `client/api/bookings.ts` — dedicated API client (AGENTS §3.4), following
   `api/trains.ts`. No new dependency.
3. `client/components/site/booking-form.tsx` — async save handler, pending and
   error UI, redirect on success, plain-language notes about the two temporary
   decisions.
4. `client/components/site/booking-form.test.tsx` — keep the validation and
   preview tests; success now asserts navigation, plus an API-error case.

No server change. No new package.
