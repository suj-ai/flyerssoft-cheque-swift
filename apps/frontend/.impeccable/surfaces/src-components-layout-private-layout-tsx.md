---
version: 1
slug: "src-components-layout-private-layout-tsx"
primary_target: "src/components/layout/private-layout.tsx"
related_targets: ["src/styles/globals.css"]
---

# Surface brief: Cheque Swift app shell and design system

Scope: the authenticated app shell (left side nav), every shared primitive, and the existing pages (overview, users, user detail, sign in, register, status screens). Light first, dark as an equal alternate.
Mode: Operate. Audience: bank cheque-operations staff at desks all day (see PRODUCT.md).
Constraints: Flyers Soft logo unchanged and violet only inside it; lock-up "Flyers Soft logo | Cheque Swift" at the top of the side nav; shadcn/ui + Tailwind tokens only; motion per Emil Kowalski's standards (.claude/skills/review-animations/STANDARDS.md).

## Direction contract

THESIS: Cheque Swift handles money, so it should feel like a well-made instrument of value: hairline precision, layered depth and one violet that only marks what can be done, what is selected and what is verified. It refuses the category default of a flat white SaaS admin with a stat-card grid.

OWN-WORLD: Aubergine side nav (faint vertical gradient, inner hairline), warm off-white canvas (#f7f6f3), white panels with layered hairline-plus-soft-drop depth, violet primary buttons (#6a1fb8, tuned to the Flyers wing) with a top sheen and soft glow, violet focus rings, selection and the double-ruled verified seal; neutrals tinted toward plum. Mona Sans throughout with its width axis widened for figures; JetBrains Mono only for cheque and request identifiers. Palette pinned by the user (purple and off-white) after seeing the graphite comp; type and composition carried over unchanged.

STORY: The operator opens the app, sees the clearing session's state in one connected KPI strip, finds the queue that needs them, acts on one cheque from an inspector, and moves on; admins manage staff from the same shell.

FIRST VIEWPORT: 264px graphite nav (lock-up, hub switcher, grouped nav with counts, user card) + 56px top bar (breadcrumb, search with shortcut hint, theme toggle, account) + page header with one near-black primary action + a single connected KPI strip + the primary table panel.

FORM: Assigned grounded candidate 5 of 7 (bullion assay marks), re-roll 1. seed:267001c64bc8789b

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Raises: action colour only on actionable elements (from warm consumer app); states stamp rather than disappear (from jet-age ticket wallet); one headline figure per panel (from catalog sleeve); wait-time drawn as proportional length (from labanotation); dense tabular columns (from datamatics).
