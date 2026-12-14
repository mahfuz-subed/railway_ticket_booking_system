# Client security TODO — UI and form review follow-ups

> **Status: Open (2026-12-12).** Source: read-only review of the Next.js client
> pages, forms and API helpers; **no code was changed by the review**. Governing:
> `../AGENTS.md` §5 and §3.4, `client/AGENTS.md`, `security-todo.md`.

## How to use

- One checkbox = one small operation. Finish and verify it before starting the
  next one.
- Mark `[x]` only after code, tests and docs are updated and the verification
  command is green.
- Add a row to the **Progress log** with date and evidence.
- Priority: **P0** = before deployment, **P1** = soon, **P2** = scheduled.
- IDs use `CLT-TASK-…` so they do not collide with the server list
  (`SEC-TASK-…`) or the accepted-risk IDs (`SEC-…`).

## Task list

- [ ] **CLT-TASK-01 (P0) — Validate the payment gateway URL before rendering it**
  - **Where:** `client/api/payments.ts` `initPayment()` and
    `client/app/payment/[reference]/pay-now-button.tsx:39`.
  - **Problem:** the helper only checks that `url` is a non-empty string. The
    button renders it as `<a href={url}>`. A compromised or mistaken server
    response containing `javascript:`/`data:` would become a clickable XSS or
    phishing link.
  - **First step:** accept only `https:` (allow `http:` for localhost dev) and
    ideally an allow-listed gateway host; reject everything else as
    `BAD_RESPONSE`.
  - **Done when:** tests cover `javascript:`, `data:`, relative and valid https
    URLs; no unsafe href can reach the DOM.
  - **Verify:** `npm test -- api/payments.test.ts` and client `build`.

- [ ] **CLT-TASK-02 (P1) — Harden `returnTo` against open redirects**
  - **Where:** `client/lib/role-destination.ts` `readSafeReturnTo()` and
    `client/lib/draft.ts` `readDraftReturnTo()`.
  - **Problem:** both use `startsWith("/") && !startsWith("//")`. A value like
    `/\evil.com` may be normalised by browsers as `//evil.com`; encoded
    backslashes can smuggle the same form. `router.push()` then leaves the app.
  - **First step:** parse the value with `URL`, require an empty origin and a
    path starting with `/`; reject backslashes and any non-relative URL.
  - **Done when:** tests reject `//evil.com`, `/\evil.com`, `https://evil.com`
    and encoded variants, while allowing `/booking?train=T101`.
  - **Verify:** `npm test -- lib/role-destination.test.ts`.

- [ ] **CLT-TASK-03 (P1) — Only navigate after a successful logout**
  - **Where:** `client/components/site-header.tsx` `onLogout()`.
  - **Problem:** `await logout()` is ignored; the UI navigates to `/` and
    refreshes even when the server refuses sign-out. The user appears logged
    out while a valid session cookie remains.
  - **First step:** check `result.ok`; on failure keep the user on the page and
    show a short error, on success push/refresh as today.
  - **Done when:** a failing logout does not navigate and shows an alert; a
    successful one does.
  - **Verify:** add a header test with a rejected `logout()`.

- [ ] **CLT-TASK-04 (P1) — Add explicit double-submit guards to async actions**
  - **Where:** `booking-form.tsx` `onSave()`, `pay-now-button.tsx` `onPay()`,
    `user-management-panel.tsx` `handleRoleChange()`, `chat-panel.tsx`
    `onSubmit()`.
  - **Problem:** buttons are disabled while pending, but the handlers do not
    check their in-flight flags at entry; two events in the same tick can still
    send two requests (duplicate booking, duplicate chat, double role change).
  - **First step:** add `if (isBusy) return` at the top of each handler; keep
    the server rules as the real authority.
  - **Done when:** a test fires two rapid submits and asserts one API call.
  - **Verify:** client `test` for at least booking and chat forms.

- [ ] **CLT-TASK-05 (P2) — Constrain client inputs and stop collecting unused PII**
  - **Where:** `booking-form.tsx` (name/email/phone), `chat-panel.tsx` (message),
    `train-search-form.tsx` (origin/destination).
  - **Problem:** no `maxLength` attributes; the booking form collects passenger
    name, email and phone that are explicitly **not saved** and only rendered
    in a preview, needlessly handling PII in browser state.
  - **First step:** add `maxLength` bounds matching the server rules (chat 2000,
    short limits for names/phones) and either remove the unused PII fields or
    label them clearly as temporary demo input.
  - **Done when:** oversized input is blocked before submit; no unsaved PII is
    held in component state without an explanation.
  - **Verify:** form RTL tests and client `typecheck`.

- [ ] **CLT-TASK-06 (P2) — Centralise API URL configuration and fail closed**
  - **Where:** 7 modules with
    `process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"`
    (`api/*.ts`, `lib/auth-client.ts`, `lib/server-auth.ts`).
  - **Problem:** a missing production variable silently targets localhost, and
    the stripping rules differ slightly between modules. Misconfiguration can
    send session cookies to an unintended host.
  - **First step:** one shared config module that validates the URL at startup;
    in production, throw if unset instead of defaulting.
  - **Done when:** all client API helpers import the shared config; a test
    asserts no hardcoded fallback in production.
  - **Verify:** client `test`, `typecheck`, `build`.

- [ ] **CLT-TASK-07 (P2) — Remove the unused sessionStorage seat draft**
  - **Where:** `client/lib/draft.ts`, imported by login/register pages.
  - **Problem:** the "seat draft" holds a `returnTo` string in
    `sessionStorage`; no code writes it any more. Dead code that also widens
    the open-redirect surface from CLT-TASK-02.
  - **First step:** delete the helper and its imports/tests once confirmed
    unused, or replace it with a validated, typed draft if the seat flow is
    revived.
  - **Done when:** no `sessionStorage` access remains in the client.
  - **Verify:** grep for `sessionStorage` / `readDraftReturnTo`; client tests.

- [ ] **CLT-TASK-08 (P2) — Keep the safe-rendering guarantees explicit**
  - **Where:** all components; `chat-panel.tsx` uses `react-markdown`.
  - **Problem:** none found today — React escapes text, there is no
    `dangerouslySetInnerHTML`, `eval`, `innerHTML`, token in `localStorage`, or
    client `console.log` of user data. `react-markdown` has no `rehype-raw`.
  - **First step:** add a small lint/CI check (or documented review step) that
    fails if those patterns are introduced, and keep the "no raw HTML" note in
    `chat-api.md`.
  - **Done when:** the guardrail is documented and verified once.
  - **Verify:** client `lint` plus a grep-based check.

## Progress log

| Date | Task | Result / evidence |
| --- | --- | --- |
| 2026-12-12 | Review performed | Concerns identified; no code changed. Tasks created. |

## Already good (no action needed)

- React escaping everywhere; no raw HTML injection sink found.
- No tokens in `localStorage`/`sessionStorage`; Better Auth httpOnly cookie.
- `credentials: "include"` used consistently; Origin checks handled server-side.
- Server-side role guards on `/dashboard/*`, `/bookings` and `/dashboard/chat`.
- API helpers validate responses at the client boundary and return typed errors.
- No `console.log` or user-data logging in committed client code.
