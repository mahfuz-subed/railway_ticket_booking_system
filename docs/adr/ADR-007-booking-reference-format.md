# ADR-007 — Human-readable booking reference

**Status:** Accepted (2026-11-30)
**Date:** 2026-11-30
**Traces:** PRD FR-15, BR-15, AC-17, D-03, UD-06

## Context
Every booking needs a unique, human-readable reference distinct from the
internal database ID (FR-15 promoted to P0). The generation strategy is still
open (UD-06). Uniqueness must hold under concurrent booking creation.

## Decision (recommendation)
- Format: `RTB-<YYYYMMDD>-XXXXXX`, where the date is the booking's journey date
  in Asia/Dhaka and `XXXXXX` is six uppercase base-32 characters produced by
  Node's built-in `crypto.randomBytes` (no new dependency).
- Store `reference` on the booking document with a **unique index**. On a
  duplicate-key error, retry generation a small bounded number of times; if all
  retries fail, return a `500` with a generic message and log the incident.
- Keep the internal MongoDB ObjectId separate and never expose it as the
  customer-facing reference.
- Display the reference in booking confirmation, list and detail views.

## Options considered
| Option | Benefit | Cost / reason not chosen |
| --- | --- | --- |
| Sequential counter | Short, sortable | Guessable, needs a counter document / atomic increment. |
| MongoDB ObjectId only | No generation code | Not meaningfully human-readable. |
| Timestamp + random suffix (chosen) | Readable, unguessable, collision-safe via unique index | Small retry path on collision. |

## Consequences
- Reference uniqueness is database-enforced (consistent with NFR-01 style).
- No dependency added; no external ID service.
- AC-17 tests uniqueness and human-readability; format tests live in services.

## Approval
Accepted by the owner on 2026-11-30.
