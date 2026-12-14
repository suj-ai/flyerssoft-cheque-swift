# Flyers Passport — Design guidelines

These rules turn the **Flyers Soft design system** into code. Every screen, global component and
feature component follows them. Most rules are enforced automatically (see [Enforcement](#enforcement));
the rest are checked in review.

- **Source of truth:** the Flyers Soft design system artifact (tokens, logos, fonts, motion).
- **Token file:** [`src/styles/globals.css`](src/styles/globals.css) — the only file allowed to contain raw
  colour, shadow or easing values.
- **Primitives:** [`src/components/ui/`](src/components/ui) — shadcn/ui, already re-skinned to the brand.

---

## 1. The five rules

1. **Tokens, never values.** Use utilities built from brand tokens (`bg-surface-raised`, `text-ink-muted`,
   `shadow-elevation-1`, `text-h3`, `ease-out-expo`). No hex, `rgb()`, `hsl()`, arbitrary colours
   (`bg-[#…]`) or `style={…}`.
2. **shadcn/ui only.** Build from `@/components/ui` and `@/components/common`. No other component or
   styling library (MUI, Ant, Chakra, Mantine, Headless UI, styled-components, Emotion…).
3. **Obsidian first.** Dark (Obsidian) is the default theme; Paper (light) must look equally right.
   Never hard-code a colour that only works in one theme — the semantic tokens switch for you.
4. **Violet is for action.** Flyers Violet marks the one primary action and the focused/selected state.
   It is not decoration.
5. **Quiet by default.** Hairlines, not boxes; elevation, not borders; one accent per view.

---

## 2. Colour

### Semantic tokens (use these)

| Purpose                       | Utility                                                                       | Notes                                         |
| ----------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------- |
| Page background               | `bg-surface-page` / `bg-background`                                           | Obsidian `#0A0B0D` · Paper `#F5F4F0`          |
| Cards, panels                 | `bg-surface-raised` / `bg-card`                                               | Pair with `shadow-elevation-1`                |
| Recessed areas, table headers | `bg-surface-sunken` / `bg-muted`                                              |                                               |
| Inputs                        | `bg-surface-well`                                                             | Pair with `shadow-well`                       |
| Menus, dialogs, popovers      | `bg-surface-overlay` / `bg-popover`                                           | Pair with `shadow-elevation-2`                |
| Hover wash                    | `bg-surface-hover`                                                            | Rows, ghost buttons, menu items               |
| Modal backdrop                | `bg-scrim`                                                                    | Already used by Dialog / AlertDialog          |
| Primary text                  | `text-ink` / `text-foreground`                                                |                                               |
| Secondary text                | `text-ink-muted`                                                              | Descriptions, table cells                     |
| Tertiary text                 | `text-ink-subtle`                                                             | Hints, metadata, placeholders                 |
| Dividers                      | `border-line-hairline` (default `border`)                                     |                                               |
| Emphasised dividers           | `border-line-strong`                                                          |                                               |
| Control outlines              | `border-line-control`                                                         | Inputs, checkboxes                            |
| Primary action                | `bg-action` `hover:bg-action-hover` `active:bg-action-press` `text-on-action` | Use `<Button>` instead of composing this      |
| Accent text / links           | `text-accent-text`                                                            | Violet-600 on Paper, Violet-300 on Obsidian   |
| Selected / tinted backgrounds | `bg-accent-tint`                                                              | Selected nav item, default badge              |
| Focus                         | `outline-focus-ring`                                                          | Applied globally on `:focus-visible`          |
| Status                        | `text-success` `text-danger` `text-info`                                      | Tint backgrounds with opacity: `bg-danger/12` |

### Cheque scans

A captured cheque image keeps its own colours in both themes: paper never inverts. The cheque
renderer (`features/cheques/components/cheque-image.tsx`) is the only user of these.

| Utility                                      | Use                                                   |
| -------------------------------------------- | ----------------------------------------------------- |
| `fill-scan-backdrop`                         | Scanner bed around the paper                          |
| `fill-scan-paper` / `stroke-scan-tint`       | Security-tinted stock and its guilloche               |
| `fill-scan-print` / `fill-scan-print-strong` | Pre-printed labels, bank name, MICR band              |
| `fill-scan-pen` / `fill-scan-pen-alt`        | Handwriting; the second ink marks re-inking           |
| `fill-scan-whiteout` / `fill-scan-sticker`   | Correction fluid, stickers (defect samples)           |
| `stroke-scan-flag` / `stroke-scan-caution`   | Flag outlines and low-confidence outlines on the scan |

`font-hand` (Caveat, self-hosted) is for handwriting on scans only, never UI text.

### Raw palette (rarely)

`violet-700 … violet-100`, `obsidian`, `paper` exist for brand moments (marketing panels, the auth
gradient). Feature code should almost always reach for the semantic tokens above.

### Rules

- Tailwind's default palette is **removed** (`--color-*: initial`). `bg-red-500`, `text-gray-400`,
  `bg-white` do not exist and will not compile — this is intentional.
- One violet element per view should dominate: the primary button. Secondary actions use `secondary`,
  `outline` or `ghost`.
- Status colours carry meaning only (success, error, info). Never use `danger` for emphasis.
- **Never** use purple-to-blue gradients, rainbow gradients or neon glows. The only glow is
  `shadow-action` on the primary button.
- The logo wing gradient (`--logo-wing-*`) is for the logo only.

---

## 3. Typography

Fonts: **Geist** (UI) and **Geist Mono** (labels, code, data), self-hosted from `src/assets/fonts`.

| Utility        | Size / line height | Use                                                               |
| -------------- | ------------------ | ----------------------------------------------------------------- |
| `text-display` | 72 / 72, 600, −4%  | Marketing hero only                                               |
| `text-h1`      | 56 / 60, 600       | Auth and landing headlines                                        |
| `text-h2`      | 40 / 44, 600       | Page titles (`PageHeader`)                                        |
| `text-h3`      | 24 / 32, 600       | Card, section and dialog titles                                   |
| `text-body-lg` | 18 / 28            | Lead paragraphs                                                   |
| `text-body`    | 16 / 26            | Default body (set on `<body>`)                                    |
| `text-small`   | 14 / 22            | Tables, descriptions, inputs, buttons                             |
| `text-label`   | 12 / 16, 500, +6%  | Mono uppercase eyebrows, badges: `font-mono text-label uppercase` |
| `text-metric`  | 56 / 56, 500       | Dashboard numbers (`tabular-nums`)                                |
| `text-code`    | 13 / 22            | Inline code, request IDs (`font-mono`)                            |

- Each utility sets size, line height, tracking and weight together. Do not override with
  `leading-*`/`tracking-*` unless there is a documented reason.
- **Sentence case** everywhere: "Create user", not "Create User". Labels in mono uppercase are the
  only exception (CSS does the uppercasing).
- Long-form text: wrap in `prose-width` (68ch). Headings already `text-wrap: balance`.

---

## 4. Space, radius, depth

- **Spacing:** 4px grid — Tailwind's default spacing scale (`gap-2` = 8px, `p-6` = 24px). Prefer
  `gap-*` over margins. Page gutters come from `container-page`.
- **Radius:** `rounded-sm` 6px (controls), `rounded-md` 10px (cards, badges), `rounded-lg` 14px
  (panels, dialogs). Pills (`rounded-full`) only for avatars and status dots.
- **Elevation** replaces borders:
  - `shadow-elevation-0` — flat outline (inline panels)
  - `shadow-elevation-1` — cards, tables
  - `shadow-elevation-2` — menus, popovers, dialogs
  - `shadow-well` / `shadow-halo` / `shadow-halo-danger` — input rest / focus / invalid
- **Never:** coloured left-border "callout" cards, icons inside coloured square tiles, double borders,
  or a card inside a card.

---

## 5. Iconography

- [lucide-react](https://lucide.dev) only, rendered at **1.5px stroke** (global CSS) and `size-4`
  (16px) inside controls, `size-5` in empty states.
- Icons accompany text; an icon-only button needs `aria-label` and a `Tooltip`.
- No decorative icon tiles — place the icon inline with the label.

---

## 6. Motion

| Token              | Value | Use                                                    |
| ------------------ | ----- | ------------------------------------------------------ |
| `--duration-press` | 120ms | Button press scale (`active:scale-[0.97]`)             |
| `--duration-ui`    | 180ms | Hover, colour, focus transitions                       |
| `--duration-state` | 240ms | Open/close of menus and dialogs                        |
| `--duration-enter` | 420ms | Page/section entrance (`animate-fade-up`)              |
| `--loader-delay`   | 200ms | Spinners appear only after this (`animate-delayed-in`) |

- Easing: `ease-out-expo` for entrances, `ease-out-quart` for UI, `ease-in-out` for loops.
- Loading: `OrbitLoader` for inline work (built into `<Button loading>`), `Skeleton` (sweep) for
  content, `RouteProgress` hairline for navigation. No full-screen spinners.
- `prefers-reduced-motion` disables all animation globally — never re-enable it per component.

---

## 7. Components

### Primitives (`src/components/ui`)

| Component                              | Brand decisions                                                                                                                                                                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`                               | Variants `default` (violet, `shadow-action`), `secondary`, `outline`, `ghost`, `link`, `destructive`. Sizes `sm`, `default`, `lg`, `icon*`. `loading` keeps width and shows `OrbitLoader`. 44px min touch target on coarse pointers. |
| `Input` / `Textarea` / `SelectTrigger` | `bg-surface-well shadow-well`, `shadow-halo` on focus, `shadow-halo-danger` when `aria-invalid`.                                                                                                                                     |
| `Form*`                                | `FormMessage` always reserves one line (no layout jump). `FormRootError` shows form-level server errors.                                                                                                                             |
| `Card`                                 | `bg-card` (= `surface-raised`) `shadow-elevation-1 rounded-md`.                                                                                                                                                                      |
| `Dialog` / `AlertDialog`               | `bg-scrim` backdrop with blur, `bg-surface-overlay shadow-elevation-2`, `text-h3` title.                                                                                                                                             |
| `Alert`                                | `default`, `info`, `success`, `destructive`: tinted wash, never a coloured left border.                                                                                                                                              |
| `Badge`                                | Mono uppercase label: `default` (violet tint), `secondary`, `success`, `destructive`, `outline`.                                                                                                                                     |
| `Skeleton`                             | Sunken block with the sweep animation.                                                                                                                                                                                               |
| `Toaster` (Sonner)                     | Branded surface, follows the theme store.                                                                                                                                                                                            |

### Composites (`src/components/common`, `layout`, `feedback`)

`PageHeader`, `EmptyState`, `TextFormField`, `SelectFormField`, `BrandLogo`, `ThemeToggle`,
`PublicLayout`, `PrivateLayout`, `RootLayout`, `GlobalErrorDialog`, `RouteProgress`, `PageSkeleton`,
`StatusScreen`, `NotFoundScreen`, `RouteErrorScreen`.

### Composition rules

- A page = `PageHeader` + content. Content is a `Card`/`Table` on `surface-page`, not nested cards.
- Forms: `Form` + `TextFormField`/`SelectFormField` + one primary `Button` (verb label: "Create user",
  "Save changes", "Sign in" — never "Submit" or "OK").
- Destructive confirmations use `AlertDialog` with a `destructive` action that names the object
  ("Delete user").
- Empty, loading and error states are designed, not afterthoughts: `EmptyState`, `Skeleton` that
  mirrors the final layout, and inline `Alert` where the data would be.

---

## 8. States

| State            | Treatment                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Hover            | `bg-surface-hover` or the next action shade; 180ms `ease-out-quart`                           |
| Focus            | Global 2px `focus-ring` outline, 3px offset. Inputs add `shadow-halo`. Never remove outlines. |
| Active / pressed | `scale-[0.97]` (buttons), `action-press`                                                      |
| Selected         | `bg-accent-tint text-accent-text`                                                             |
| Disabled         | `disabled:opacity-50 disabled:pointer-events-none`; keep the label readable                   |
| Invalid          | `aria-invalid` → `shadow-halo-danger`, message in `text-danger` under the field               |
| Loading          | `<Button loading>`, skeletons for content; keep layout stable                                 |

---

## 9. Errors & feedback

The app has one error pipeline: the HTTP client turns every failure into an `ApiError`, and React
Query's `QueryCache`/`MutationCache` route it. Pick the channel with the query/mutation `meta`:

| Situation                                           | Channel                                       | How                                                                              |
| --------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Field validation (Zod)                              | Inline under the field                        | Automatic via `useZodForm`                                                       |
| Server field issues (`details[]`, e.g. email taken) | Inline under the field, **no toast**          | `meta: { errorMode: 'fields' }` + `applyServerErrors(error, form.setError)`      |
| Form-level server error (wrong password)            | `FormRootError` at the top of the form        | `meta: { errorMode: 'manual' }` + `applyServerErrors(…, { rootFallback: true })` |
| Transient failure (403, 404, 409, 500…)             | Sonner toast, deduplicated, request ID on 5xx | Default (`errorMode: 'global'`)                                                  |
| Blocking (offline, service down, session expired)   | Global `AlertDialog`                          | Always — even in `fields`/`manual` mode                                          |
| Success after a mutation                            | Sonner success toast                          | `meta: { successMessage: 'User created.' }`                                      |

Copy: say what happened and what to do next, in sentence case, without blame or jargon
("You appear to be offline. Check your connection, then try again."). Never show raw error
messages, stack traces or codes to users; request IDs go in a `font-mono` reference line.

---

## 10. Logo

- Files: `src/assets/brand/` — `flyers-soft-logo.svg` (Paper), `flyers-soft-logo-on-dark.svg`
  (Obsidian), `mark.svg` / `mark-on-dark.svg`. Always render through `<BrandLogo variant="full|mark" />`,
  which swaps for the theme.
- Do not recolour, stretch, add effects or place the logo on violet or busy backgrounds. Keep clear
  space of at least the mark's height around it.

---

## 11. Accessibility

- WCAG 2.2 AA contrast: the token pairs above already pass; do not put `ink-subtle` on `surface-sunken`
  for essential text.
- Every input has a visible `FormLabel`. Errors are linked via `aria-describedby` (handled by `Form*`).
- Touch targets ≥ 44px on coarse pointers (`pointer-coarse:min-h-11`, built into `Button`).
- Dialogs trap focus and restore it (Radix). Toasts are announced; blocking errors use `AlertDialog`.

---

## Enforcement

| Rule                                                                   | Enforced by                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------- |
| No raw hex in `className` / `cn()` / `cva()`                           | ESLint `no-restricted-syntax`                     |
| No arbitrary colour utilities (`bg-[#…]`, `text-[rgb(…)]`)             | ESLint `no-restricted-syntax`                     |
| No `style={…}`                                                         | ESLint `no-restricted-syntax`                     |
| No competing UI libraries                                              | ESLint `no-restricted-imports`                    |
| No direct `axios` in features/components (use `api` from `@/lib/http`) | ESLint `no-restricted-imports`                    |
| Features imported only through their barrel (`@/features/<name>`)      | ESLint `no-restricted-imports`                    |
| Only brand colours exist                                               | `@theme { --color-*: initial; }` in `globals.css` |

Run `pnpm lint` before pushing; CI should run it too.

---

## Adding a new shadcn/ui component

1. From `apps/frontend`: `pnpm dlx shadcn@latest add <component>`.
2. Open the generated file in `src/components/ui/` and fix the import to `import { cn } from '@/lib/utils'`
   if needed. Remove any dependency it adds that competes with ours (e.g. `next-themes`: use
   `useThemeStore` instead).
3. Re-skin it with the brand:
   - surfaces → `bg-surface-overlay` + `shadow-elevation-2` (floating) or `bg-surface-raised` +
     `shadow-elevation-1` (inline);
   - borders → elevation or `border-line-hairline`;
   - controls → `bg-surface-well shadow-well`, `focus-visible:shadow-halo`,
     `aria-invalid:shadow-halo-danger`, `rounded-sm`;
   - text → `text-small`/`text-h3`, `text-ink-muted` for descriptions;
   - motion → `duration-(--duration-state) ease-out-expo`.
4. Check both themes (toggle in the header) and keyboard focus, then run `pnpm lint`.
5. If it needs a value that has no token, **add the token to `globals.css`** (both themes) and document
   it here. Do not inline the value.

## Adding a feature component

Put it in `src/features/<name>/components/`, compose it from `ui/` and `common/` primitives, and
promote it to `src/components/common/` only once a second feature needs it.
