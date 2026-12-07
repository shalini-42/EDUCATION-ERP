# Phase 7 QA report

Run against the production build (`npm run build`, `npm run preview`) in headless Chromium 158 with Playwright and axe-core 4.

## What was checked

| Check | Scope | Result |
| --- | --- | --- |
| Horizontal overflow | 67 role/route combinations at 375, 768 and 1366 px (201 page loads) | 0 pages overflow |
| Console and page errors | same 201 loads | 0 errors |
| axe-core WCAG 2 A and AA, plus best practices | same 201 loads, plus signed-out pages, open dialog, open mobile menu, notification panel, search results | 0 violations |
| Keyboard | Tab never reaches the closed mobile menu; focus stays inside open dialogs over 60 Tab presses; Escape closes dialogs, menus and the mobile drawer | pass |
| Print | Receipt in print mode hides the sidebar and header | pass |
| End-to-end flows | 15 checks: route guards, sign-in and out, admission to enrolled student, fee payment to receipt, payroll to salary slip, persistence across reload, reset, 4 kinds of corrupted storage, a failed page chunk | 15 of 15 pass |
| Unit and component tests | Vitest and React Testing Library | 80 of 80 pass |
| TypeScript | `tsc --noEmit` | 0 errors |
| Lint | oxlint | 0 errors, 44 advisory warnings (see below) |
| Build | `npm run build` | passes |

## Problems found and fixed in this phase

| Problem | Impact | Fix |
| --- | --- | --- |
| Low colour contrast: muted text, success, danger and warning text, white text on green, red and amber fills | 1,342 failing elements on 34 pages | Darkened muted text; added `-ink` and `-solid` colour variants; nudged the gloss gradient start for white-text contrast |
| Hidden "Actions" table header label escaped its scroll box and widened the page | Pages scrolled sideways by up to 359 px on a phone | Scroll boxes now contain absolutely positioned children; cards can shrink inside grids; button groups wrap |
| Table columns with no header text | Screen readers announced blank headers | Hidden "Actions" label |
| Scrollable tables not reachable by keyboard | Keyboard users could not scroll them | Scroll regions are focusable and labelled |
| Dialogs did not trap focus | Tab could leave an open dialog | Focus trap with Escape and focus return |
| Closed mobile menu still focusable | Hidden links in the Tab order | Menu is hidden from keyboard and screen readers when closed; Escape closes it |
| No skip link | Keyboard users had to Tab through the whole menu | Skip link (placed so it does not cover the menu button) |
| Login page had no top-level heading on phones; 404 page had no landmark or heading | Screen reader navigation | Headings and landmarks corrected |
| Calendar day dots used `aria-label` on a plain span; calendar heading skipped a level | axe errors | `role="img"`; correct heading level |
| Search box carried combobox attributes it is not allowed to have | axe critical error | Removed |
| Header search box and Help icon did nothing; dashboard year dropdown had no effect | "Fake buttons" | Global search and a Help dialog are now real; the year dropdown now shows only the current year, with the others disabled |
| Damaged saved data could blank the screen | White page with no way out | Bad storage falls back to sample data; every route sits under an error boundary with Reload and Reset demo data |
| Chart library blocked the dashboard on slow connections | Slow first view | Charts load after the page; shared libraries are split into cacheable files |
| Library seed lent more copies than existed; platform seed had schools over their plan limit; enrollment chart was a perfectly straight line | Wrong or odd-looking data | Seed data corrected (earlier phases) |

## Performance (indicative)

Measured with `vite preview`, which does not compress responses, so real hosting with gzip or Brotli will transfer less.

| Page | Local | Simulated slow 4G + 4x slower CPU (median of 4) |
| --- | --- | --- |
| Admin dashboard, heading visible | about 1.1 s | about 3.6 s |
| Admin dashboard, first chart | n/a | about 4.8 s |

App code is about 54 KB; React (206 KB), forms and validation (117 KB), router (93 KB) and charts (490 KB, dashboard and reports only) are separate cacheable files. Every module loads on first visit only.

## Not verified, so please check yourself

- Only Chromium was tested. Safari, Firefox and older mobile browsers were not.
- No real phone or tablet was used. Layouts were tested at 375, 768 and 1366 px viewports.
- No manual screen reader testing (NVDA, JAWS, VoiceOver). Automated checks catch about a third of accessibility problems; real assistive-technology testing is still needed.
- Print output was checked for hidden navigation, not for page breaks on every document.
- Colour contrast was checked by axe on computed colours; text over the gradient sidebar and buttons is only approximated by axe.
- Large data volumes were not tested. The demo has about 50 students, and tables paginate client-side.

## Lint notes

The 44 oxlint warnings are React Compiler advisory rules, not defects: 23 are "set state in effect" (forms re-seed themselves when a dialog opens, a deliberate pattern), 10 are "impure function in render" (reading today's date to initialise state), 8 are "only export components" (hooks and constants exported from component files), and 3 are library-compatibility notices from react-hook-form.
