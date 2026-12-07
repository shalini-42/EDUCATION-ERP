# Frontend Architecture

```
src/
  app/          App, router (route table), providers (React Query + Auth)
  components/   ui (primitives), common, layout (sidebar/header), charts
  features/     auth, dashboard (one folder per module, added per phase)
  hooks/        usePopover
  layouts/      AppShell
  lib/          utils (cn, INR formatting), navigation (role -> menu)
  mocks/        demo data, kept apart from components
  services/api/ Axios client (unused until a backend exists)
  types/        shared TypeScript types
  validations/  Zod schemas
  styles/       Tailwind v4 theme tokens and glossy utilities
  test/         Vitest setup and tests
```

## Conventions
- Role access: `lib/navigation.ts` defines menus; `RequireAuth` guards routes. Demo only.
- Components never import mock data directly except demo-only widgets; modules will read through `services/` adapters from Phase 2.
- Heavy chart code is lazy-loaded.

## Data flow (Phase 2)
`page -> hooks/useSchoolData -> hooks/useRepository (React Query) -> services/school (repositories) -> adapters/localRepository (localStorage)`.
To connect a real backend, implement the same `Repository<T>` interface with Axios in `services/adapters/` and swap it in `services/school.ts`. Pages and hooks stay unchanged.

New folders: `components/tables`, `components/dialogs`, `components/forms`, `features/{admissions,students,parents,classes,academics}`.

## Phase 3 additions
- Keyed records (attendance sheets, marks, timetable periods, submissions) use `Repository.upsertMany`, with ids like `<sectionId>_<date>` or `<examId>_<studentId>_<subjectId>`.
- Pure logic lives beside features: `features/examinations/results.ts` (ranking, pass rules), `features/attendance/attendanceUtils.ts` (tallies), `lib/grading.ts`.
- `useLearner()` resolves which student the Student and Parent demo roles see.
- Routes use `lazy` loaders (see `app/router.tsx`) so each module is its own chunk.

## Phase 4 additions
- `lib/fees.ts` (installments, concession and discount, late fees, status) and `lib/payroll.ts` are pure and unit-tested.
- `features/fees/useFeeBook.ts` joins students, structures, accounts and payments into per-student summaries; fee screens read from it.
- Staff records are the single source for teachers: `useClassLookup()` derives its teacher list from the staff repository.
- Staff attendance sheets (`scope: 'staff'`) are shared by Attendance and HR.
- New printable routes: `/fees/receipt/:id`, `/payroll/slip/:id`.

## Phase 5 additions
- Pure logic: `lib/library.ts` (loans, fines), `lib/certificates.ts` (template text per certificate type), `lib/communication.ts` (audience rules).
- Hostel night roll call reuses `MarkSheet` with `scope: 'hostel'`.
- Tabs can be opened from the menu with `?tab=` (Library, Fees) so role menus can deep-link.
- New printable route: `/certificates/:id`.

## Phase 6 additions
- `lib/platform.ts` (MRR, days left, plan limits) is pure and tested.
- `features/dashboard/useDashboardData.ts` computes live school figures once for the dashboard and the analytics overview.
- `features/reports/ReportView.tsx` is the shared report layout; each report in `reports.tsx` only supplies figures, columns and CSV rows.
- School profile is a single settings record read through `useSchoolSettings()`. `SchoolLetterhead` renders the name and logo on receipts, slips, report cards and certificates.
- Super Admin pages live in `features/super-admin`, guarded by `RequireRole allow={['super_admin']}`.

## Phase 7 additions
- **Resilience:** `app/router.tsx` wraps all routes in one error boundary (`RouteError`, `ErrorState`). `localRepository` treats damaged storage as missing and reseeds.
- **Accessibility conventions:** every scrollable region is focusable with a label; icon buttons have `aria-label`; text colours use the `-ink` tokens and solid fills with white text use the `-solid` tokens (see `styles/index.css`); `.overflow-x-auto` is `position: relative` so hidden labels cannot widen the page; dialogs use `Modal` (focus trap, Escape, focus return).
- **Performance:** `vite.config.ts` splits vendor libraries; chart components are lazy (`components/charts/LazyCharts.tsx`).
- **Header:** `GlobalSearch` (role-scoped) and `HelpDialog` live in `components/layout`.
- **QA:** `qa/` holds the browser scripts; they run against `vite preview`.
