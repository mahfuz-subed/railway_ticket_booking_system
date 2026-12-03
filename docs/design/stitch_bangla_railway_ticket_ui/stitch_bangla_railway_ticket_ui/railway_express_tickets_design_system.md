---
version: alpha
name: Railway Express Tickets
description: v1 passenger booking UI tokens; derived exactly from ../ui-ux-plan.md §8 and client/tailwind.config.ts. Imports into Google Stitch as a design system.
colors:
  navy: "#0B2A4A"
  green: "#1E7A5A"
  cream: "#F7F4EC"
  ink: "#12212E"
  muted: "#5B6B77"
  border: "#D8DEE4"
  amber: "#B45309"
  danger: "#B42318"
  surface: "#FFFFFF"
  on-navy: "#FFFFFF"
  on-green: "#FFFFFF"
typography:
  display:
    fontFamily: "system-ui"
    fontSize: 2.5rem
    fontWeight: 700
    lineHeight: 1.1
  display-mobile:
    fontFamily: "system-ui"
    fontSize: 1.875rem
    fontWeight: 700
    lineHeight: 1.2
  heading-lg:
    fontFamily: "system-ui"
    fontSize: 1.75rem
    fontWeight: 600
    lineHeight: 1.2
  heading-md:
    fontFamily: "system-ui"
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "system-ui"
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "system-ui"
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "system-ui"
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.3
rounded:
  sm: 4px
  md: 8px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
motion:
  focus-response:
    duration: 150ms
    timingFunction: ease-out
  single-reveal:
    duration: 300ms
    delay: 0ms
    timingFunction: ease-out
components:
  header:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
    rounded: 0px
    padding: 16px 24px
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "{colors.on-green}"
    rounded: "{rounded.sm}"
    padding: 12px 20px
    typography: "{typography.label}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sm}"
    padding: 12px 20px
    typography: "{typography.label}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 12px 14px
    typography: "{typography.body}"
  train-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 20px
  ticket-card:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 24px
  meta-text:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.muted}"
    rounded: 0px
    padding: 4px
    typography: "{typography.body-sm}"
  divider:
    backgroundColor: "{colors.border}"
    rounded: 0px
    height: 1px
  banner-warning:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.amber}"
    rounded: "{rounded.sm}"
    padding: 16px
  banner-error:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.sm}"
    padding: 16px
---

## Overview

A passenger-first booking interface for Bangladeshi intercity rail. The subject
matter is the railway itself: departure boards, route timelines and paper ticket
stubs. Guests browse and compare trains without an account; authentication is
asked for only when a passenger commits to a booking. The UI should feel calm,
legible and trustworthy at a busy station — never like a checkout or a fintech
dashboard. This file is the importable design system for Google Stitch; values
come from the approved `ui-ux-plan.md` §8 and `client/tailwind.config.ts` and are
**fixed**. It is a supporting artifact, not a new design decision.

Scope: Guest (R-00) and Passenger (R-01) screens only, pages P-01…P-11.
Railway operator/administrator screens are Phase 4 concepts — do not generate,
link or imply them. No payment, checkout, refund, QR, PDF ticket, waitlist,
visual seat map, mobile app or email/SMS notification UI.

## Colors

The palette is a navy-and-rail-green system on a warm cream foundation.

- **Navy `#0B2A4A` (primary):** header, primary text on light surfaces, primary navigation.
- **Green `#1E7A5A`:** the sole interaction accent — active navigation, focus ring, confirmations, primary buttons.
- **Cream `#F7F4EC`:** page background and ticket-card surface; quieter than white.
- **Ink `#12212E`:** body text on light surfaces.
- **Muted `#5B6B77`:** secondary text, metadata.
- **Border `#D8DEE4`:** dividers and input outlines; carries structure, not decoration.
- **Amber `#B45309`:** warnings and informational notices.
- **Danger `#B42318`:** errors and destructive actions such as cancellation.
- **White `#FFFFFF`:** cards, inputs and dialogs.

Do not introduce new brand colours. Tint/shade an existing token if a contrast
failure must be corrected. Colour must never be the only carrier of meaning
(e.g. free vs booked seats also need text or shape).

## Typography

One family only: the system UI stack (`system-ui, -apple-system, "Segoe UI",
Roboto, sans-serif`). No webfont, no Google Fonts import, no second family.
Use `display` once per page at most; `heading-lg`/`heading-md` for structure;
`body`/`body-sm` for content. Keep line lengths under 80 characters. Use
sentence case everywhere. Do not accent a single word in a headline, do not use
ALL-CAPS labels, and do not put unnecessary typographic labels above content.
The booking reference `RTB-YYYYMMDD-XXXXXX` is the one place where a monospace-like
treatment is acceptable as data, not decoration.

## Layout

Desktop web is the primary canvas (1440px); every screen also has a 390px mobile
variant. Left-aligned content with a clear reading column; centre alignment only
for the single hero moment on the home page. Use a 24px page gutter on desktop
and 16px on mobile; 8px spacing increments. Structural lines and numbering are
information, not ornament: numbering is appropriate only for the ordered stops
timeline and no other component. Avoid identical rounded-card grids for every
section; vary structure by what the content actually is.

## Elevation & Depth

Flat by default. Use `border` dividers and `cream`/`surface` contrast to separate
regions. One soft, small shadow may be used on dialogs only. No gradient washes
as decoration, no stacked shadows, no glass effects.

## Shapes

4px radius for controls (`rounded.sm`), 8px for cards (`rounded.md`), square
corners for full-width structural regions such as the header and dividers.
Do not apply one uniform border-radius to everything regardless of hierarchy.

## Motion & Micro-interaction

At most one non-user-triggered moment across the product (the `single-reveal`
token), used once on first load of the home page. Keep `focus-response` for
interactive feedback. Motion that answers a user action — expanding a dialog,
confirming a booking, moving between steps — is welcome because it shows what
changed. No fade-and-slide entrances on each section, no hover transition on
every card, no looping decorative animation. Respect `prefers-reduced-motion`.

## Voice & Content Strategy

Write from the passenger's perspective in plain language, active voice and
sentence case. Name things by what users understand: "Find trains", "Choose
seats", "My bookings", "Cancel booking" — not internal API or data-model terms.
Buttons say exactly what happens ("Find trains", "Log in", "Cancel booking"),
never "Submit". A repeated action keeps the same name through the flow. Errors
say what happened and the next step without apologising: "That seat was just
taken. Choose another seat." Empty states invite an action. Fares are labelled
"Fare (informational)" with a visible "No payment is taken" notice; times carry
"All times in Asia/Dhaka (UTC+06:00)".

## Components

- **Header** → `{colors.navy}` with white text; brand mark, guest or passenger navigation.
- **Buttons** → `button-primary`, `button-secondary`; one primary action per screen.
- **Inputs** → `input` with visible labels, helper text and field-level error text.
- **Train card** → `train-card`; route, local times, duration, informational BDT fare, one next action.
- **Ticket card** → `ticket-card`; used for the booking reference and confirmation summary.
- **Meta text / divider** → `meta-text`, `divider`; for the Asia/Dhaka and fare notices.
- **Notices** → `banner-warning` for amber information, `banner-error` for errors.
- **Seat picker** → plain numbered list with text status; not a visual seat map.
- **Dialog** → used only for cancellation confirmation; keyboard focus stays inside.

### Component Kit files

Styled HTML sticker sheets in `components/`, with `<!-- COMPONENT: name -->`
comment markers. Read each file before use.

- **Banner** → `@components/banner.html` — `banner-info`, `banner-with-action`, `banner-dismissible`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

**Do:** design loading, empty, validation, conflict, 401-expiry, 404 and 429
states for every screen; keep all interactive elements keyboard reachable with a
2px green focus ring and 2px offset; show status with text as well as colour;
keep the footer notices on every screen; use the booking reference, never an
ObjectId, in anything user-facing.

**Don't:** introduce a payment step, checkout, invoice or "Pay now" button; show
operator/admin routes; use UTC for journey dates or local times; store tokens
in browser JavaScript; invent new palette colours or fonts; add a dependency,
webfont or icon library to the implementation; copy Stitch-generated code into
the repository before owner approval and the start of roadmap task T-34.
