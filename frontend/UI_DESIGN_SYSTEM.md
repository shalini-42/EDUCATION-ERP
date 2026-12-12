# EDUCORE ERP: school UI design system

Tokens live in `src/styles/index.css` (`@theme` and the tone classes). Pages rarely need their own colours.

## Palette
| Role | Value |
|---|---|
| Application background / alternate section | #EDF2FA / #F1F4FB (`bg-page`, `bg-dash`) |
| Sidebar / navbar | #E5EDFA / #F8FAFF |
| Primary brand / secondary brand | #315EBD / #607ED5 (`royal`, `royal-bright`) |
| Text primary / secondary | #24334D / #566580 (see note) |
| Borders | #DCE5F1 |
| Dashboard card colours | students #E5EFFF, teachers #EEE9FF, classes #E4F6EB, attendance #DFF4F7, fees #FFF0DF, admissions #FCE8EF, examinations #E9ECFF |
| Content containers | light blue #EAF1FC (`primary`), lavender #F0ECFA, mint #E8F5ED, peach #FFF2E6, light cyan #E7F5F8 (`aqua`) |

Note: the requested secondary text #68778F measures about 4.0:1 on the tinted containers, below WCAG AA (4.5:1) for small text, so body secondary text uses #566580. #68778F stays available as `text-slate` for icons and strokes.

## Using it
- `<Card>` is tinted by default using the module accent. Printable documents pass `tone="white"`. Choose a colour with `tone="mint|peach|lavender|aqua|primary|blue|purple|green|cyan|orange|pink|indigo|teal|yellow|gray"`.
- The module accent is one map in `src/layouts/AppShell.tsx` (`accents`). Cards, table headers, row hovers and empty states inside `<main>` follow it.
- `StatCard` colours itself from its label (or pass `tone`). Logic: `src/lib/tones.ts`.
- Dashboards use `DashboardHero` and `Panel` from `components/common/DashboardParts.tsx`. Shortcuts and "View all" links appear only for pages the role's menu contains.
- Directory pages use `ViewToggle` and `DirectoryCard` (`components/common/DirectoryCard.tsx`).
- Forms group fields with `FormSection`. Loading states use `components/ui/Skeleton.tsx`; page navigation shows a thin progress bar from `AppShell`.
- Motion is short (140 to 200 ms): `animate-pop` for modals, `animate-slide` for toasts, `popover` for menus. All of it is disabled under `prefers-reduced-motion`.
