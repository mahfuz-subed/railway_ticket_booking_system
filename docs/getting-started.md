# Getting Started — Railway Ticket Booking System

> **Status: PARTIAL (backup/recovery section only). No application code.**
> Application setup, install, run and test commands are **TBD** — no framework
> has been initialized and no package installed yet. Do not invent commands.
> Derived from `PRD.md` v1.1, `architecture.md` v1.0, `ADR-004` and
> `security-and-risk-analysis.md` (SEC-06).

**Version:** 0.1 · **Date:** 2026-12-01

---

## 1. Local database prerequisite

ADR-004 requires MongoDB transactions, so the local MongoDB instance must run
as a **single-node replica set**. A standalone `mongod` without a replica set
does not support the booking transaction. Exact start/configuration commands
will be written here when setup is approved.

---

## 2. Manual backup before seeding (SEC-06)

The seed script writes inventory (`trains`, `stations`, `seats`). Take a dump
before running it, and after any demo data you want to keep.

```bash
mongodump --db railway_tickets --out ./backups/<descriptive-name>
```

Use a descriptive name that includes the date, for example
`2026-12-01-initial-seed`. Store backups outside the repository or ensure the
`backups/` directory is ignored.

---

## 3. Restore

```bash
mongorestore --db railway_tickets --drop ./backups/<descriptive-name>/railway_tickets
```

`--drop` replaces the current database contents. Confirm the target database
name and backup path before running it; this is destructive.

---

## 4. Operational notes

- Backups are **manual** in v1 — no scheduled backup service or other
  infrastructure (C-04, SEC-06).
- Never commit credentials, connection strings or real data. Use `.env.example`
  with key names only (`AGENTS.md` §3.8).
- After a failed booking transaction, verify that neither a booking nor
  reservations were created before retrying.
- Log inspection must show no passwords, tokens or password hashes
  (`NFR-09`, security test ST-12).

---

## 5. TBD sections

| Section | Status |
| --- | --- |
| Prerequisites (Node LTS, MongoDB version) | TBD — no versions committed |
| Install dependencies | TBD — package installation not approved yet |
| Run `client/` and `server/` | TBD — no framework initialized |
| Run tests (Vitest/Supertest/RTL) | TBD |
| Rate-limit / Origin configuration steps | TBD — values approved in ADR-003, not implemented |

These sections will be written when implementation setup is approved.
