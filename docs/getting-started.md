# Getting Started — Railway Ticket Booking System

> **Status: updated 2026-12-05.** Commands below are copied from the two
> `package.json` files and verified locally. A single-node MongoDB replica set
> is still required by ADR-004 for booking transactions; the seed script is not
> implemented yet.

**Version:** 0.2 · **Date:** 2026-12-05

---

## 1. Prerequisites

- **Node.js LTS** — use the same major version locally, in CI and in deployment.
  The exact major is not yet pinned in a manifest.
- **MongoDB** running as a **single-node replica set**. A standalone `mongod`
  does not support the transaction that ADR-004 requires. Exact start/config
  commands are still to be written after the setup task is approved.

---

## 2. Install

Both packages have lockfiles. From the repository root:

```bash
cd client && npm ci
cd server && npm ci
```

Installing from the root is not supported: there is no workspace tooling
(ADR-002).

---

## 3. Environment variables

Copy each example file to `.env` and fill in local values. Never commit `.env`.

| Package | Keys | Purpose |
| --- | --- | --- |
| `client/` | `NEXT_PUBLIC_API_URL` | API base URL, default `http://localhost:5000/api`. |
| `server/` | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLIENT_ORIGIN` | Better Auth secret, server URL and allowed browser origin. |
| `server/` | `DB_USER`, `DB_PASS` | Credentials used by `src/config/db.ts`. |

`NEXT_PUBLIC_API_URL` stays at `/api`: Better Auth strips that suffix, while
the domain API client appends `/v1` for routes such as
`/api/v1/admin/users/role`.

Known gap: `server/src/config/db.ts` currently builds the MongoDB URI with a
hard-coded host and reads only the credentials from the environment. Moving the
whole connection string into an environment variable is a separate task.

---

## 4. Run locally

```bash
# terminal 1 — API, port 5000
cd server && npm run dev

# terminal 2 — Next.js, port 3000
cd client && npm run dev
```

`npm run build` followed by `npm run start` runs the production build of either
package.

---

## 5. Tests and checks

| Command | Client | Server |
| --- | --- | --- |
| Unit / integration tests | `npm test` | `npm test` |
| Type check | `npm run typecheck` | `npm run typecheck` |
| Lint | `npm run lint` | `npm run lint` |
| Production build | `npm run build` | `npm run build` |
| Format / check | `npm run format`, `npm run format:check` | `npm run format`, `npm run format:check` |

Server API tests use Supertest against the exported Express app; no port is
opened. Better Auth session lookup and the admin `user` collection are stubbed
in the admin tests, so they do not require a live database.

---

## 6. Manual backup before seeding (SEC-06)

The future seed script will write inventory (`trains`, `seats`). Take a dump
before running it, and after any demo data you want to keep.

```bash
mongodump --db railway_tickets --out ./backups/<descriptive-name>
```

Use a descriptive name that includes the date, for example
`2026-12-01-initial-seed`. Store backups outside the repository or ensure the
`backups/` directory is ignored.

---

## 7. Restore

```bash
mongorestore --db railway_tickets --drop ./backups/<descriptive-name>/railway_tickets
```

`--drop` replaces the current database contents. Confirm the target database
name and backup path before running it; this is destructive.

---

## 8. Operational notes

- Backups are **manual** in v1 — no scheduled backup service (C-04, SEC-06).
- Never commit credentials, connection strings or real data. Use `.env.example`
  with key names only (`AGENTS.md` §3.8).
- After a failed booking transaction, verify that neither a booking nor
  reservations were created before retrying.
- Log inspection must show no passwords, tokens or password hashes (NFR-09,
  security test ST-12).
- HTTPS and the `Secure` cookie flag are deployment-time concerns, not part of
  the local demo.
