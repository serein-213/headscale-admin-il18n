# Headscale Admin — Design System (`DESIGN.md`)

> Single source of truth for visual tokens, contrast, typography, interaction states, and component rules.
> Grounded in calm, high-density operations-console design (anti-slop: no purple gradients, no glassmorphism, no decorative hero bloat).

## 1. Visual Theme & Atmosphere
- **Mode:** Dual-mode console — **Graphite Dark** (default for dark OS) and **Warm Paper Light**.
- **Character:** Restrained, low-glare, tabular, border-defined (flat elevation via `1px` hairlines instead of heavy drop shadows).
- **Accent discipline:** Warm amber (`--hs-accent`) is reserved strictly for brand mark, primary CTA, active focus rings, sorted-column indicator, and selected states.

## 2. Color Tokens & Roles

| Token | Light | Dark | Role | Target Contrast |
| --- | --- | --- | --- | --- |
| `--hs-bg` | `#f3f1eb` | `#11100e` | Page canvas | — |
| `--hs-bg-elev` | `#fbfaf7` | `#191816` | Elevated surfaces (cards, tables, panels, inputs) | — |
| `--hs-bg-mute` | `#e9e4d8` | `#23211d` | Hover rows, active segmented buttons, tag chips | — |
| `--hs-sidebar` | `#ece7dc` | `#151412` | Left navigation rail | — |
| `--hs-fg` | `#1b1a17` | `#eeeae2` | Primary text | ≥ 13:1 |
| `--hs-muted` | `#5f5a50` | `#a49e93` | Secondary text, table headers, labels | ≥ 6.0:1 |
| `--hs-faint` | `#6e685e` | `#8f897e` | Nav group labels, placeholders, subtle glyphs | **≥ 4.6:1 (AA)** |
| `--hs-line` | `rgba(27,26,23,0.10)` | `rgba(238,234,226,0.10)` | Default hairline border | — |
| `--hs-line-strong` | `rgba(27,26,23,0.18)` | `rgba(238,234,226,0.18)` | Input & button borders | — |
| `--hs-accent` | `#8d6230` | `#d4a054` | Primary action, focus ring, active sort | ≥ 5.2:1 on CTA |
| `--hs-accent-soft` | `rgba(141,98,48,0.12)` | `rgba(212,160,84,0.14)` | Focus halo, selected row, brand mark bg | — |
| `--hs-ok` / `--hs-ok-soft` | `#2c7349` / `12%` | `#73c08d` / `12%` | Online, healthy, approved | ≥ 4.5:1 |
| `--hs-warn` / `--hs-warn-soft` | `#9a6312` / `12%` | `#e2b45d` / `14%` | Pending approval (Headscale 0.30+), expiring | ≥ 4.5:1 |
| `--hs-bad` / `--hs-bad-soft` | `#9d4336` / `12%` | `#e08a7a` / `12%` | Offline, unhealthy, expired, destructive | ≥ 4.5:1 |

## 3. Typography Rules
- **UI Sans:** `'Space Grotesk'` (`@font-face` declared with `font-weight: 300 700`), falling back to `"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`.
- **Monospace:** `"Cascadia Mono", "Sarasa Mono SC", Consolas, ui-monospace, monospace` for IPs, IDs, CIDR routes, keys, CLI commands, and timestamps.
- **Standard Weights Only:** Use `400` (body), `500` (labels/headers), `600` (titles/buttons/names), `700` (brand mark). Avoid fractional synthetic weights (`550`, `620`, `650`).
- **Numeric Alignment:** Always apply `font-variant-numeric: tabular-nums` to metrics, counts, IPs, and timestamps.

## 4. Spacing, Shape & Motion Tokens
- **Radii:** `--hs-radius: 10px` (panels, tables, cards), `8px` (inputs, buttons, nav items), `6px` (tags, segmented buttons), `999px` (status pills, filter chips, dots).
- **Table Row Height:** `--hs-row: 48px` (minimum height on desktop; flexible `min-height` so wrapped mobile metadata never clips).
- **Motion:** `--hs-ease: cubic-bezier(0.2, 0.8, 0.2, 1)`, `--hs-dur: 140ms`. Subtle color/border/background transitions on all interactive controls; respect `prefers-reduced-motion`.

## 5. Accessibility & Interaction Rules
- **Focus Ring:** Every interactive element (`.hs-btn`, `.hs-ghost-btn`, `.hs-nav a`, `.hs-seg button`, `.hs-tabs button`, `.hs-chip`, table header buttons, `<summary>`, interactive `<tr>`) must render a visible `:focus-visible` ring using `--hs-accent` / `--hs-accent-soft`.
- **Keyboard Rows:** Any clickable `<tr>` that opens a drawer must have `tabindex="0"` and handle `Enter`/`Space`.
- **i18n:** No hardcoded English strings for visible labels, `aria-label`, or `title`.

## 6. Component Primitives & Legacy Rules
- **Preferred primitives:**
  - `src/lib/parts/StatusPill.svelte` — unified `ok | warn | bad | neutral` dot + pill badge.
  - `src/lib/parts/TagList.svelte` — unified tag pills (`tag:` prefix stripped).
- **No legacy Skeleton styling in UI components:** Avoid adding `variant-filled-*`, `variant-soft-*`, `variant-ghost-*`, `bg-surface-*`, `border-surface-*`, `text-gray-*`, or `<Accordion>` in refactored screens. Use `.hs-*` semantic classes instead.
- **No inline layout hacks:** Avoid `style="..."` for padding/flex alignment where a class belongs.
