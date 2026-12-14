# Chat API — create a chat message

> **Status: Implemented (2026-12-11).** Governing: `../AGENTS.md` §3.3/§3.6/§4/§5,
> ADR-009 (Better Auth session), ADR-005 (native MongoDB driver +
> express-validator), `role-based-dashboard.md` §12.

## 1. Scope

Owner-requested extension of the passenger chat UI shell: the typed message is
sent to the server, a Gemini reply is generated, and **one chat document is
saved**. Streaming remains a separate future feature; the existing GET
`/chats/general` and `/chats/stream` demo routes are left out of this change.

No chat history/list endpoint yet, no admin access, no deletion.

## 2. Endpoint

- **Method / URL:** `POST /api/v1/chats` (`openapi.yaml` uses `/v1/chats`
  because its `servers.url` is `/api`).
- **Auth:** logged-in **passenger**. Owner id comes from
  `authSession.getSessionActor(req)`, never from the body. Guest → `401`,
  other roles → `403`.
- **Body:** `{ "text": "..." }`, a trimmed string of 1–2000 characters.
  Invalid or missing text → `422` before any AI call or database write.
- **Origin:** state-changing POST requires an allowed Origin; otherwise
  `403 CSRF_REJECTED` (checked before the session and body).
- **Query/params:** none; unknown fields are ignored.

## 3. Server flow

1. The controller checks session and role, then validates the body.
2. The service reads `getGeminiKey()` from `config/env.ts`. If either Gemini
   value is missing, it returns a `500 CHAT_NOT_CONFIGURED` error. Config is
   validated **when the handler runs**, not at module import, so importing the
   Express app in tests does not require Gemini secrets.
3. `GoogleGenAI.interactions.create({ model, input: text })` is called with
   `apiKey` (camelCase — the SDK's actual option name). The returned
   `output_text` is the assistant reply; empty output is a `502 AI_ERROR`.
4. One document is inserted into `chats` with the session-derived `ownerId`,
   user text, reply, model and UTC `createdAt`. `_id` is never serialized.
5. Response `201`: `{ "data": { "message": "..." }, "meta": { "requestId": "..." } }`.

Errors: `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN` / `403 CSRF_REJECTED`,
`422 VALIDATION_FAILED`, `500 CHAT_NOT_CONFIGURED`, `502 AI_ERROR`. No secret,
prompt or owner id is returned to the client.

## 4. Files

- Server: `chat.model.ts` (document + public type), `chat.service.ts` (AI call
  and save), `chat.controller.ts`, `chat.route.ts` (POST route and validation),
  `chat.api.test.ts` (Supertest with a mocked AI client).
- Existing `chat.route.ts` type errors are fixed and its `console.log` calls
  replaced with structured logging; the two GET demo routes keep working.
- Client: `client/api/chat.ts` helper and `ChatPanel` wiring are implemented —
  sending text appends the user bubble and then the returned assistant reply,
  with an error state on failure.
- No new dependency: `@google/genai` is already in `server/package.json`.
- No new ADR: this is an endpoint and collection addition, not a change to the
  agreed architecture.

## 5. Booking data access (2026-12-12)

The chat can answer questions about the **signed-in passenger's own latest
booking**. A small intent check recognises "latest/last booking", "booking
reference", "confirmation", "receipt" and "transaction/tran id". On a match the
service reads one document with `findOne({ ownerId }, { sort: { createdAt: -1 } })`
using the session-derived `ownerId`; nothing is taken from the browser and
another passenger's booking is never read. The facts are passed to Gemini with
an instruction to answer only from them.

A gateway transaction id is **not stored** anywhere (payment init generates it
and sends it to SSLCommerz, but no document keeps it). When asked for a
transaction id, the prompt tells Gemini to say so and give the booking
reference instead. With no booking, the prompt says the passenger has no
bookings yet. FAQ matching and plain chat remain fallbacks; no raw document is
returned to the client — only the phrased reply.

The same auth/role check applies as before (passenger only), so this is not a
new way to read bookings.

## 6. Internal FAQ (2026-12-11)

The chat service has a small, hardcoded sample FAQ list in
`server/src/modules/chat/chat.faq.ts`. It covers general policies: no refund
policy, no trains between midnight and 6:00 AM, the 1–6 seat limit, schedules
in Asia/Dhaka (UTC+06:00), the `RTB-YYYYMMDD-XXXXXX` reference format, the
SSLCommerz demo payment flow, and that cancellation is not available yet.

`findMatchingFaq(text)` lowercases the question and counts keyword overlaps;
the highest-scoring FAQ wins. On a match, Gemini receives the official FAQ
question and answer plus the passenger's question, with an instruction to
answer from that entry and not invent policy. With no match, the original text
is sent unchanged. No database collection, embedding search or new dependency
is added for this sample.

## 7. Client rendering (2026-12-11)

Assistant replies are rendered with `react-markdown`, pinned to **10.1.0** in
`client/package.json`. The user's own messages stay plain text.

Dependency justification (`AGENTS.md` §7): Gemini returns `**bold**`, `*` bullet
lines and paragraphs; hand-rolling a parser would be a fragile second
formatter. `react-markdown` is a small, widely used, maintained renderer with
TypeScript types, was not already used, and does not parse raw HTML by default
(no `rehype-raw`), so model output cannot inject markup. Installation reported
0 vulnerabilities. No server change.

## 8. Verification (2026-12-11; booking access 2026-12-12)

- Supertest (12 chat tests): passenger saves a chat and gets the reply; guest →
  `401`; non-passenger → `403`; bad text → `422`; bad Origin → `403`;
  missing config → `500`; empty AI output → `502` with no save; a refund
  question sends the FAQ answer to Gemini; an unrelated question is sent as-is;
  a booking question queries only the session owner's latest booking; a
  transaction-id question says the id is not stored; no bookings is handled.
- Client (4 API-helper tests + 3 page tests): sending text appends the user
  message and the returned reply; markdown bold and bullet lists render in the
  assistant bubble; loading state and errors are covered. Full client suite:
  26 files, 105 tests pass.
- Server: full suite 86/87 pass — the one failure is the unrelated payments
  agg test from the earlier concurrent edit. Both packages pass `typecheck`
  and `build`.
