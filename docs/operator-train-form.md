# Operator train form — spec and design plan

> **Status: Implemented — owner approved the spec 2026-12-05; UI, API client
> wiring (`POST /api/v1/trains`), and tests complete.** Governing sources:
> `../AGENTS.md`, ADR-012, ADR-013, `train-creation-api.md`,
> `role-based-dashboard.md`, `database-design.md` §4.3, `design/DESIGN.md`.

## 1. Scope

An operator can open `/dashboard/trains` from the **Trains** link in the
sidebar to see the trains management layout and click **New train** to open
`/dashboard/trains/new`. The creation form collects the information needed for
a `trains` document and submits it to `POST /api/v1/trains`. Listing, viewing
details, updating, and deleting trains are planned for later operations.

The link is **operator-only**. Admin keeps the user-management link and does not
get this one; the roles stay distinct as in `role-based-dashboard.md`.

## 2. Fields (from `database-design.md` §4.3)

| Field | Control | Rule |
| --- | --- | --- |
| Train number | text input | Required; pattern `^[A-Z][0-9]{2,5}$` (e.g. `T101`). |
| Train name | text input | Optional. |
| Timezone | read-only text | Always `Asia/Dhaka (+06:00)`; not editable. |
| AC fare | number input | BDT taka, two decimals, ≥ 0. Store as paisa later. |
| NON_AC fare | number input | BDT taka, two decimals, ≥ 0. Store as paisa later. |
| Stops | repeating rows | At least 2 rows. Each: station code (3–5 uppercase letters), order (automatic from row position), arrival `HH:mm` optional, departure `HH:mm` optional. |

Actions: **Add stop**, **Remove** per row, **Preview train**. The preview renders
the collected values in a read-only summary and states plainly that nothing was
saved. No `fetch`, no API client, no `console.log`.

## 3. Visual design (approved direction)

### Color
| Token | Hex | Role |
| --- | --- | --- |
| `rail-navy` | `#0B2A4A` | Section structure and header band. |
| `rail-green` | `#1E7A5A` | The single action: Preview train. |
| `rail-cream` | `#F7F4EC` | Page surface (existing project token). |
| `rail-ink` | `#12212E` | Primary text. |
| `rail-border` | `#D8DEE4` | Quiet dividers. |
| `rail-amber` | `#B45309` | Only the "not saved yet" notice. |

The cream background is kept because it is the project's approved design system,
not because it is a fashionable default.

### Type
One family: the project's system sans. Sizes: 30px page heading, 18px section
heading, 14px fields/body, 12px station metadata. Use `tabular-nums` for times
and fares. No new font, no all-caps eyebrow above every heading, no decorative
arrows, no numbered markers except the stop sequence (which is genuinely ordered).

### Layout
Two columns on desktop, one column on mobile, left-aligned throughout. The
right column is the memorable element: a **timetable rail** where each stop is a
row joined by a vertical rule, showing order number, station code and
arrival/departure times. Everything else stays quiet.

```
TRAIN IDENTITY              ROUTE & TIMETABLE
number  [ T101 ]            1  DAC   08:00 → --:--
name    [ Intercity 101 ]   2  CHT   11:40 → 12:05
AC fare [ 325.00 ]          [ Add stop ]
NON_AC  [ 250.00 ]
Asia/Dhaka (+06:00)         [ Preview train ]
Notice: nothing is saved yet — preview only.
```

### Principles
- Spend the boldness in the timetable rail; avoid a grid of identical cards.
- Structural lines encode order and station relationships, not decoration.
- Labels are sentence case and name the field the operator actually fills.
- Error text says what to fix, e.g. "Use a station code like DAC."

## 4. Implementation operations (one at a time)

1. Approve this spec — done.
2. Add the page, form and operator Trains link — done.
3. Add colocated RTL tests and run typecheck/test/lint/build; sync the docs —
   done. (Badge was not needed; existing `Card`, `Input`, `Label` and
   `Button` were used, so no dependency was added.)

## 5. Verification before done

- RTL: the form renders all fields; Add/Remove changes stop rows; Preview shows
  a local summary; no `fetch` call is made.
- Sidebar test: operator sees the Trains link, admin and passenger do not.
- Page test: `requireRole(["operator"])` is called.
- `npm run typecheck`, `npm test`, `npm run build` in `client/` pass.

No new dependency, no new API endpoint, and no change to the booking flows.
