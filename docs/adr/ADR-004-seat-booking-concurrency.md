# ADR-004 — Double-booking prevention and multi-seat atomicity

**Status:** Accepted (2026-11-30)
**Date:** 2026-11-30
**Traces:** PRD NFR-01, BR-01/03/08/09, FR-08/09/12, AC-07/08/09/11, D-06, UD-02

## Context
Two passengers may pick the same numbered seat at the same time. A booking can
contain up to 6 seats, so the database must guarantee both (a) no seat is
reserved twice for the same train/date and (b) either all selected seats are
reserved or none are. Application-level checks alone are insufficient (NFR-01).

## Decision (recommendation)
1. Introduce a `seat_reservations` collection: one document per reserved seat
   with `trainId`, `journeyDate` (Asia/Dhaka calendar date), `seatId`, `class`,
   `bookingId`.
2. Create a **unique compound index** on `(trainId, journeyDate, seatId)`. This
   is the database-level no-double-booking guarantee.
3. Create a booking by inserting all reservation documents and the booking
   document inside a **single MongoDB transaction**. A duplicate-key error
   aborts the transaction and is mapped to a structured `409` (BR-09).
4. Cancel by deleting all reservations for the booking in one transaction;
   deletion releases the seats for reuse (BR-08). The booking itself is marked
   `cancelled`, not deleted.
5. Local MongoDB must run as a **single-node replica set** so transactions are
   available. This is an operational setup requirement, documented in
   `getting-started.md` before implementation.

## Options considered
| Option | Benefit | Cost / reason not chosen |
| --- | --- | --- |
| Unique index only | Simpler, no replica set | Cannot guarantee all-or-nothing for 6 seats; partial reservations possible. |
| Transaction only | Atomic across seats | Does not by itself prevent two concurrent transactions from reserving the same seat. |
| Application lock / queue | No DB constraints | Still application-dependent; violates NFR-01 and adds infrastructure. |
| Two-phase soft holds | Better UX (60s hold) | Timers, expiry, extra state; explicitly deferred by the owner. |
| Unique index + transaction (chosen) | Both guarantees, mapped cleanly to `409` | Requires replica set and careful duplicate-key handling. |

## Consequences
- BR-01's whole-train/day lock is enforced naturally: the key contains only
  train + date + seat, not origin/destination.
- Cancellation frees seats because reservation documents are removed.
- Tests must cover concurrent booking (AC-08) and non-overlapping-segment
  rejection (AC-09), with a replica-set-capable test database.
- No seat hold/pre-reservation state exists in v1.

## Approval
Accepted by the owner on 2026-11-30, including the single-node replica set
requirement for local development.
