---
version: 1
slug: "src-features-dashboard-pages-dashboard-page-tsx"
primary_target: "src/features/dashboard/pages/dashboard-page.tsx"
related_targets: ["src/features/cheques/index.ts"]
---

# Surface brief: Overview (my desk)

Scope: the Overview route `/` (dashboard feature) and the cheque desk panels it composes from the cheques feature. Inherits the app-shell world (see src/components/layout/private-layout.tsx brief); no DESIGN or token changes.
Mode: Operate. Audience: cheque reviewers at desks all day; admins also manage staff.
Job: the first screen after sign-in tells the operator what is waiting on them, in due order, and gets them into the next cheque in one action. Clearing stays the session dashboard; the Overview only carries a compact session pulse that links there.
User decisions (2026-12-14): "My desk" over merge or supervisor view; staff block admins only and compact; a small personal tally of the reviewer's own day (mocked, labelled demo data).
States: loading (skeletons mirror rows and rail), empty queue (teaches where items come from), queue error (inline, retry), overdue and under-30-min rows, co-sign rows (1 of 2 signed by someone else), presentment closed, member vs admin.

## Direction contract

THESIS: The Overview is the operator's desk, not a report: it owns "what do I do next", ranked by the review clock, and refuses the stat-card grid by giving the width to one queue and keeping figures in a narrow rail.

OWN-WORLD: The shell world unchanged: linen side nav on the canvas (near-black in dark; aubergine is the sign-in plate only, never the nav), content on an inset linen panel, white hairline panels, violet only on Start next review, focus and selection. The signature move is SLA drawn as proportional length: each row's bar fills with the share of its review window already used, ink at rest, warning under 30 min, danger when overdue, always with the words beside it. Mona Sans widened figures; JetBrains Mono for cheque numbers.

STORY: The operator lands, reads how many cheques wait on them and whether the oldest is overdue, presses Start next review or opens a row, checks time left to presentment close and their own tally, and moves on. Admins also see pending invites and the newest staff.

FIRST VIEWPORT: PageHeader (greeting, one-line lead with count and oldest SLA; Demo data badge, Capture cheque secondary, Start next review primary). Below, a two-column grid: "Waiting on you" table (up to 8 rows: SLA text and bar, cheque number and payee with reason or co-sign marks, AED amount right) and a 21rem rail: presentment clock with day track, Your day tally, Session pulse linking to Clearing, Staff panel (admins only).

FORM: Queue with side rail, grounded candidate 1 of 7, locked by the user over the dealt lead. seed:90cbeba7f14dea36

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
