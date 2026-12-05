# Train creation API — spec and plan

> **Status: Proposed — owner decisions 2026-12-05; implementation gated on
> approval.** Governing: `../AGENTS.md`, ADR-009, ADR-012, ADR-013,
> `database-design.md` §4.3, `operator-train-form.md`.

## 1. Scope

Save the train collected by the operator form. Record the creator's user id on
the document so future edit/delete/read-own rules can be enforced. **Only create
is implemented now.** No edit, delete or private read-own endpoint yet; public
search/detail stay as they are.

## 2. Endpoint

`POST /api/v1/trains`

- **Auth:** session required; actor role `operator` or `admin`. Actor id/role
  come from the server session.
- **Origin check and rate limit** apply; no new dependency.
- **Request:**

```json
{
  "number": "T101",
  "name": "Intercity 101",
  "acFareBdt": "325.00",
  "nonAcFareBdt": "250.00",
  "stops": [
    { "stationCode": "DAC", "departureTime": "08:00" },
    { "stationCode": "CHT", "arrivalTime": "11:40", "departureTime": "12:05" }
  ]
}
```

- **Server-derived fields:** `classes[].fareBdtMinor` (taka × 100, integer),
  `classes[].class`, `stops[].order` (1-based row position), `timezone`,
  `utcOffset`, `createdBy`, `createdAt`, `updatedAt`.
- **Success `201`:** `Location: /api/v1/trains/T101` and
  `{ "data": { ...saved train... }, "meta": { "requestId": "01J..." } }`.
  No MongoDB ObjectId is serialized.
- **Errors:** `401 AUTH_REQUIRED`, `403 ROLE_FORBIDDEN`, `403 CSRF_REJECTED`,
  `409 TRAIN_NUMBER_TAKEN`, `422 VALIDATION_FAILED`, `429 RATE_LIMITED`, `500`.

## 3. Validation rules

| Field | Rule |
| --- | --- |
| `number` | Required; `^[A-Z][0-9]{2,5}$`; unique in the collection. |
| `name` | Optional; trimmed; reasonable max length. |
| fares | Required; decimal taka ≥ 0; converted to integer paisa on the server. |
| `stops` | At least 2; unique station codes; codes `^[A-Z]{3,5}$`; times `HH:mm` in Asia/Dhaka. |

Unknown request fields are ignored, never spread into the insert.

## 4. Data-model change

Add to `trains`: `createdBy` (string user id from the session). Add index
`{ createdBy: 1 }`; create the already-documented unique index `{ number: 1 }`
in code at startup. `database-design.md` is updated in the same change as code.

## 5. Files planned (one operation at a time)

1. Approve this spec and ADR-013; update `api-specification.md`, `openapi.yaml`
   and `database-design.md`.
2. Server: extend session actor with `id`; add `TrainError`, create service
   function, controller and route in the existing `train/` module; update the
   centralized error handler; add index creation.
3. Tests: service unit tests + Supertest (`201`/`401`/`403`/`409`/`422`/CSRF).
4. Wire the client form to the endpoint and show the saved result.
5. Final doc sync and full verification.

No new package. No change to booking, availability or payment flows.
