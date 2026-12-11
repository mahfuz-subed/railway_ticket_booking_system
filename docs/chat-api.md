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

## 5. Verification (2026-12-11)

- Supertest (7 chat tests): passenger saves a chat and gets the reply; guest →
  `401`; non-passenger → `403`; bad text → `422`; bad Origin → `403`;
  missing config → `500`; empty AI output → `502` with no save.
- Client (4 API-helper tests + 2 page tests): sending text appends the user
  message and the returned reply; errors are shown in an alert. Full client
  suite: 26 files, 104 tests pass.
- Server: full suite 81/82 pass — the one failure is the unrelated payments
  agg test from the earlier concurrent edit. Both packages pass `typecheck`
  and `build`.
