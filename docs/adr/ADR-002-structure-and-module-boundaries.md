# ADR-002 — Two-package structure and module boundaries

**Status:** Accepted (2026-11-30)
**Date:** 2026-11-30
**Traces:** `AGENTS.md` §3.1/§3.3/§7, PRD C-05, NFR-08, architecture §5–6
**Amendment 2026-12-05 (owner instruction):** implemented modules use
`model`/`service`/`controller`/`routes`. The `repository` and `types` files in
items 2 and 4 are planning history, not the current module shape.

## Context
The owner asked to evaluate a "modular monolith structure" but to ignore it and
keep the structure given previously. The existing agreed structure is two
independent packages (`client/`, `server/`) with a layered, per-feature server
layout. We need explicit module boundaries without introducing new layers or
tooling.

## Decision (recommendation)
1. Retain `client/` and `server/` with separate `package.json`, lockfile and
   config. **No** npm workspaces, pnpm, Turborepo or Nx.
2. Keep the agreed server layers: `config`, `modules/<feature>/{routes,controller,service,repository,types}`, `middlewares`, `db`, `app.ts`, `server.ts`.
3. Feature modules: `auth`, `user`, `train`, `seat`, `booking`. A shared kernel
   holds only config, DB connection, error types, validation helpers and
   middleware — no business rules, no `utils/` dumping ground.
4. Dependency direction: `routes → controller → service → repository → DB`.
   Cross-module calls go through a module's **service** API only; no module
   imports another module's repository or controller.
5. All API calls from the browser go through per-feature API client modules; no
   Next.js route handlers proxying the Express API.

## Options considered
- **Modular monolith with shared packages (rejected by owner instruction).**
  Would add shared-domain packages and tooling; no benefit at local demo scale.
- **Monorepo tooling (rejected).** Workspace caching/orchestration is overhead
  for two packages and two commands.
- **Single Next.js application (rejected).** Conflicts with ADR-001 and the
  agreed Express backend.

## Consequences
- Simple to navigate and test; no cross-package source imports; no shared types
  across the network boundary.
- `booking` service may read `train`/`seat` via their services but owns all
  reservation writes.
- Future phase 4 (railway management) would add a module, not restructure the
  repository — but only after a PRD amendment.

## Approval
Accepted by the owner on 2026-11-30. Confirmed: keep the `client/` + `server/`
layered structure; ignore modular-monolith restructuring.
