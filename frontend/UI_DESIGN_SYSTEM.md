# EDUCORE ERP: premium light UI design system

Defined in `src/styles/index.css` (`@theme` tokens) and used through shared components, so a page rarely needs its own colours.

## Palette
| Role | Token | Value |
|---|---|---|
| Page background | `bg-page` | #F3F6FC |
| Sidebar | `bg-sidebar` | #F8FAFF |
| Navbar, tables | white | #FFFFFF |
| Card border | `border-line` | #E5EAF3 |
| Primary text | `text-ink` | #1E293B |
| Secondary text | `text-muted` | #5B6B82 (see note) |
| Brand blue | `bg-royal` | #315EFB |
| Brand blue for text | `text-royal-ink` | #2347D1 |
| Input fill | `bg-field` | #F8FAFF |
| Tints | blue #EAF2FF, purple #F2EDFF, green #E9F8F0, orange #FFF3E5, pink #FFF0F3, cyan #E8F8FC, yellow #FFF9E8, gray #F0F3F9 | |

Note: #64748B (the requested secondary text) measures 4.2:1 on the blue tint, below WCAG AA (4.5:1) for small text. `text-muted` is therefore a slightly deeper #5B6B82; #64748B remains available as `text-slate` for icons and strokes.
`text-royal-ink` exists for the same reason: #315EFB is used for fills, active states and charts, but text on pastel tints needs the deeper blue.

## How to use it
- `<Card>`: white (tables, receipts, forms inside modals). `<Card tone="accent">`: soft panel in the current module's accent colour. `tone="blue|purple|green|orange|pink|cyan|yellow|gray"`: fixed colour.
- `<StatCard label=... />`: picks its colour from the label (students blue, teachers purple, classes green, revenue orange, attendance cyan, pending pink); pass `tone` to override. Logic is in `src/lib/tones.ts`.
- `<ChartCard tone="...">`: tinted chart container.
- Module accent: `AppShell` sets `data-accent` on `<main>` from the URL (see `accents` in `src/layouts/AppShell.tsx`). Panels (`tone="accent"`), table headers (`.th-tint`) and row hovers (`.row-hover`) follow it. Change a module's colour in that one map.
- Sidebar: light, strong blue (`gloss`) active item. Two menu items that share a path (for example `/fees` and `/fees?tab=pending`) now highlight only the exact one.

## Not changed
Routes, authentication, permissions, role dashboards, data and hooks, the services layer and tests. No backend or database files are touched by this change.
