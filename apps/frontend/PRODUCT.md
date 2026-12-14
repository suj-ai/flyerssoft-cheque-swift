# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Bank and branch cheque-operations staff. They scan, verify and clear cheques all day at a desk in a
bright office, working through queues, statuses, exceptions and approvals. Administrators also manage
the staff accounts that can use the system.

## Product Purpose

Cheque Swift is the back-office workspace a bank's cheque team uses to move cheques from capture to
clearance quickly and correctly. Success: an operator always knows what needs their attention next,
can act on it without hunting, and never misreads a status or an amount.

## Positioning

Built by Flyers Soft as "Cheque Swift": speed of clearance with no loss of accuracy. (Inferred from
the product name; confirm before using it in copy.)

## Operating Context

Long desk sessions, repeated many times a day, in office lighting. Keyboard and mouse on desktop
monitors; tablets and phones are secondary. Users read amounts, cheque numbers, account numbers,
dates and statuses constantly.

## Capabilities and Constraints

- Today the app ships authentication (sign in, register), an overview dashboard and user management
  (list, detail, create, delete, roles admin/member). Cheque workflow screens (clearing, review
  queue, inspector, capture, settlement, audit trail) exist as mockups on a mocked API with
  synthetic data; there is no cheques backend yet.
- Stack: React 19, Vite, Tailwind v4, shadcn/ui (Radix), lucide icons, Sonner toasts. Single CSS
  token file `src/styles/globals.css`; ESLint enforces "tokens only" brand rules.
- Undecided: the cheque data model, statuses and queue structure.

## Brand Commitments

- Parent brand: Flyers Soft. The Flyers Soft logo is used unchanged.
- Palette: purple and off-white (user decision, 2026-12-14, replacing an earlier "violet in the logo
  only" decision the same day). Violet tuned to the logo wing is the interface accent.
- Typeface: Mona Sans (user approved, 2026-12-14).
- Product lock-up: Flyers Soft logo, a divider, then "Cheque Swift", at the top of the left side
  navigation.
- Navigation is a left side nav, not a top header bar (user decision, 2026-12-14).
- Light theme is primary; a dark theme must also be well made (user decision, 2026-12-14).

## Evidence on Hand

- Logos: `src/assets/brand/` (full logo and mark, light and on-dark versions).
- No real cheque data, customers or metrics exist yet; demo data must be labelled as such.

## Product Principles

1. Next action first: every screen makes the operator's next task obvious.
2. Numbers are sacred: amounts, IDs and dates are legible, aligned and never ambiguous.
3. Status at a glance: state is carried by consistent colour, text and shape, never colour alone.
4. Calm for long sessions: low visual noise, comfortable contrast, no decoration that tires the eye.

## Accessibility & Inclusion

WCAG 2.2 AA. Keyboard-complete workflows. Status never conveyed by colour alone.
