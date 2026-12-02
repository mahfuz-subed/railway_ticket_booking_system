# ADR-006 — Asia/Dhaka date wire format and time handling

**Status:** Accepted (2026-11-30)
**Date:** 2026-11-30
**Traces:** PRD §6.3, BR-16, NFR-11, AC-18, D-08, UD-10, `AGENTS.md` §3.6 (amended)

## Context
Railway schedules use Asia/Dhaka (UTC+06:00). A journey date must never shift a
day through UTC conversion. The policy is approved (D-08) but the exact wire
format and implementation library are open (UD-10). `AGENTS.md` §3.6 was amended
to allow this exception to the UTC-only rule.

## Decision (recommendation)
1. **Journey date on the wire and in storage:** a plain calendar date string
   `YYYY-MM-DD` (e.g. `2026-12-10`). Never a JavaScript `Date`, never converted
   to a UTC instant.
2. **Schedule times:** local wall-clock strings `HH:mm` (24-hour), stored with
   train-level metadata `timezone: "Asia/Dhaka"` and `utcOffset: "+06:00"`.
   Displayed and queried as local times, not UTC.
3. **Time-dependent rules** (BR-04 future departure, BR-08 cancellation cutoff)
   combine journey date + local time into an instant only inside the service
   layer, explicitly using the Asia/Dhaka zone. The cutoff reference is the
   origin-stop departure (assumption A-08 — still unconfirmed in AMB-09).
4. **Audit timestamps** (`createdAt`, `updatedAt`) may be UTC ISO-8601 strings,
   but must never be used to derive journey dates or schedules.
5. **Library:** propose one small date library (Luxon) for zone-aware
   comparisons. Justification: correctness of timezone arithmetic is central to
   this domain and built-in `Intl` requires bespoke conversion code. This adds
   one dependency and requires approval under `AGENTS.md` §7.
6. Tests pin the process timezone to Asia/Dhaka and include a near-midnight case
   proving no date shift (AC-18).

## Options considered
| Option | Benefit | Cost / reason not chosen |
| --- | --- | --- |
| Store everything as UTC instants | One time model, no library | Violates D-08; near-midnight journey dates shift. |
| Built-in `Intl` only | No dependency | Custom conversion logic is easy to get wrong; more tests needed. |
| Explicit local dates/times + Luxon (chosen) | Matches domain, predictable | One dependency and a documented dual time model. |

## Consequences
- `api-contract.md` and `data-model.md` must state the exact field formats.
- Serialization/parsing helpers are part of the shared kernel, not business
  services, and carry no domain rules.
- A-08 must be confirmed before implementing the cancellation cutoff.

## Approval
Accepted by the owner on 2026-11-30, including the Luxon dependency. Assumption
A-08 (origin-stop cancellation cutoff) remains unconfirmed.
