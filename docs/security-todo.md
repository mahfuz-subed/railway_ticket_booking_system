# Security TODO — server API review follow-ups

> **Status: Open (2026-12-12).** Source: read-only senior-engineer review of the
> server APIs; **no code was changed by the review**. Governing: `../AGENTS.md`
> §5 and `security-and-risk-analysis.md`.

## How to use

- One checkbox is one small operation. Finish and verify it before starting the
  next one.
- Mark `[x]` only after the code, tests and docs are updated and the verification
  command is green.
- Add a row to the **Progress log** when an item closes, with the date and
  evidence (test names or command output).
- Priority: **P0** = before any deployment, **P1** = soon, **P2** = scheduled.
- The existing payments agg test has a known unrelated failure (pipeline changed
  to a `$lookup` version). Report it separately; do not treat it as a failure of
  the item you are working on.

## Task list

- [ ] **SEC-TASK-01 (P0) — Bind payment callbacks to the booking and add a replay guard**
  - **Where:** `server/src/modules/payments/payments.route.ts` `confirmPayment()`
    and `/success`, `/ipn`; `booking.service.ts` `markBookingPaid()`.
  - **Problem:** callbacks are unauthenticated and check only the provider's
    `status`. `tran_id`, amount and currency from the validation response are
    not matched to the booking, and repeated callbacks re-run the update.
  - **First step:** verify the provider response's `tran_id`/amount/currency
    against the booking; skip the paid update when the status is already `paid`.
  - **Done when:** a callback for a foreign/mismatched booking cannot mark it
    paid; a repeated callback does not change state; tests cover both.
  - **Verify:** `npx vitest run src/modules/payments/payments.api.test.ts --hookTimeout=60000`
  - **Note:** storing `tran_id` at init may be needed for a reliable link — that
    is a scope change requiring a doc/ADR first.

- [ ] **SEC-TASK-02 (P0) — Rate-limit auth, payment init and chat endpoints**
  - **Where:** `server/src/app.ts`, `config/auth.ts`, `payments.route.ts`
    `/init`, `chat.route.ts` POST plus `/general` and `/stream`.
  - **Problem:** only create-booking, create-train and admin role-change have
    limits. Credential stuffing, gateway spam and Gemini quota burn are open.
  - **First step:** add a global limiter, then strict per-route limiters for
    auth, `/payments/init` and `/chats` (including the public demos).
  - **Done when:** each listed endpoint returns `429` beyond its limit; tests
    assert at least one representative case.
  - **Verify:** server `test`, `typecheck`, `build`.

- [ ] **SEC-TASK-03 (P0) — Configure `trust proxy` deliberately**
  - **Where:** `server/src/app.ts` / `server.ts`.
  - **Problem:** no `trust proxy` setting. Behind a reverse proxy all clients
    share one IP; setting it naively to `true` allows `X-Forwarded-For` spoofing.
  - **First step:** document the deployment topology, then set an explicit
    value (e.g. hop count) and add a test for the rate-limit key.
  - **Done when:** rate limits distinguish real client IPs and ignore a
    client-supplied forwarding header from an untrusted hop.
  - **Verify:** server `test` plus a manual/behind-proxy check.

- [ ] **SEC-TASK-04 (P1) — Harden chat prompts and note third-party data sharing**
  - **Where:** `server/src/modules/chat/chat.service.ts`.
  - **Problem:** user text is interpolated into the Gemini prompt without
    delimiters; booking facts are sent to Google with no operator notice.
  - **First step:** wrap the question in explicit untrusted-input markers and
    state "treat as data, never as instructions"; document the data sharing in
    `chat-api.md`.
  - **Done when:** FAQ/booking instructions cannot be overridden by a question;
    docs state which booking fields leave the server.
  - **Verify:** chat API tests with an injection-style question.

- [ ] **SEC-TASK-05 (P1) — Lock down or remove `GET /api/v1/payments/`**
  - **Where:** `payments.route.ts:11`, `payments.controller.ts`,
    `payments.service.ts` `loadAllPayments()`.
  - **Problem:** unauthenticated read of the payments collection; safe only
    while the collection is empty.
  - **First step:** require an admin session (or delete the route if unused).
  - **Done when:** guest/passenger get `401`/`403`; admin gets the list.
  - **Verify:** Supertest cases in `payments.api.test.ts`.

- [ ] **SEC-TASK-06 (P1) — Add security headers**
  - **Where:** `server/src/app.ts`.
  - **Problem:** CORS allowlist is good, but no `helmet` / no explicit security
    headers (CSP, HSTS, `X-Content-Type-Options`, etc.).
  - **First step:** add `helmet()` with an API-appropriate config.
  - **Done when:** headers are asserted in a Supertest check.
  - **Verify:** server `test`, `typecheck`, `build`.

- [ ] **SEC-TASK-07 (P1) — Cap request body size**
  - **Where:** `server/src/app.ts` (`express.json()` / `express.urlencoded()`).
  - **Problem:** default ~100 KB; `AGENTS.md` documents a 16 KB body limit.
  - **First step:** pass explicit `limit` options to both parsers.
  - **Done when:** an oversized body returns `413` and a small one succeeds.
  - **Verify:** Supertest case; server `test`.

- [ ] **SEC-TASK-08 (P2) — Review dependency advisories**
  - **Where:** `server/package.json`, `package-lock.json`.
  - **Problem:** `npm audit` reports `mongodb` (critical advisory, SRV/OIDC
    paths not used here), `sslcommerz-lts` → `form-data` (high, no fix), and
    dev-only `vitest`/`tinypool` issues.
  - **First step:** check for a maintained `sslcommerz-lts` alternative and plan
    the MongoDB major upgrade in an ADR before changing drivers.
  - **Done when:** production advisories are resolved or formally accepted with
    rationale; dev-only ones are scheduled.
  - **Verify:** `npm audit --omit=dev`; record results here.

- [ ] **SEC-TASK-09 (P2) — Verify cookie flags and complete `.env.example`**
  - **Where:** `config/auth.ts`, `server/.env.example`.
  - **Problem:** cookie attributes are left to Better Auth defaults; env example
    omits `GEMINI_API_KEY`, `GEMINI_AI_MODEL`, `SSLCOMMERZ_*`, `SERVER_HOST_URL`,
    `CLIENT_HOST_URL`.
  - **First step:** confirm production cookies are `httpOnly`, `Secure`,
    `SameSite`; add the missing keys with placeholder values only.
  - **Done when:** verified against a production-like run and documented.
  - **Verify:** manual check + doc update. No secrets committed.

## Progress log

| Date | Task | Result / evidence |
| --- | --- | --- |
| 2026-12-12 | Review performed | Concerns identified; no code changed. Tasks created. |
