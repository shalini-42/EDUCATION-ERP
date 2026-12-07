# EDUCORE ERP: Project Progress

## Phase 1: Foundation and design system (approved)
- Vite + React 19 + TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`, tokens in `src/styles/index.css`), `@/` path alias.
- Design system: royal-blue palette, `.gloss`, `.gloss-deep`, `.surface`, `.glass` utilities, Plus Jakarta Sans (self-hosted).
- Primitives: Button, Card, StatusBadge, Input, FormField. Common: Logo, PageHeader, StatCard, EmptyState, ChartCard.
- Shell: AppSidebar (expandable groups, mobile drawer), AppHeader (search, help, notifications, profile menu), AppShell.
- Demo auth (localStorage role, clearly labelled): login with role picker, forgot and reset password UI, profile, sign out, route guard.
- Dashboards: full Institution Admin dashboard (KPIs, 4 charts, admissions, events, activity); summary dashboards for the other 8 roles.
- Navigation per role. Modules not yet built appear disabled with a "Phase N" tag, so no link leads to an empty page.
- Tests (Vitest + RTL): redirect, validation, role sign-in and navigation, sign out, nav config.

## Phase 2: Core school management (approved)
- Shared building blocks: DataTable (sort, pagination, row select), Modal, ConfirmDialog, Toast, SearchInput, FilterDropdown, Tabs, Breadcrumbs, Avatar, ExportButton (CSV), SelectField, TextareaField, DatePicker, ImageUploader, FileUploader.
- Data layer: `services/adapters/localRepository.ts` (localStorage, async, API-shaped), `hooks/useRepository.ts` (React Query), `hooks/useSchoolData.ts` (shared lookups), seed data in `mocks/school.ts`.
- Admissions: enquiries and applications, status counts, detail dialog, approve/reject, enrol-as-student (creates a guardian and a student), report tab, CSV export.
- Students: list with search, class and status filters, sorting, pagination, bulk status change and delete, add/edit with photo and documents, profile with tabs, promotion, transfer.
- Parents: list, add/edit/delete, profile with linked children (link and unlink), sample communication history.
- Classes & Sections: class and section creation, class teacher assignment, strength bars, class detail with section changes.
- Academics: academic years (add, set current, delete) and subjects with class and teacher allocation.
- Route guard by role: admin and principal see everything; teacher sees Classes only.

## Phase 3: Academic operations (approved)
- Attendance: daily marking per section (Present, Absent, Late, Leave, mark-all-present), teacher attendance, monthly table with per-student calendar, class-wise report and low-attendance list, CSV export. Principal view is read-only.
- Examinations: exams (add, delete, derived status), exam timetable per class, marks entry with validation against maximum marks, results with rank, grade and pass logic, class performance (subject averages, pass rate, grade distribution), printable report card.
- Timetable: class and teacher views, 7 periods x 6 days, click-to-edit periods, room and teacher clash flags (admin edits; others read-only).
- Homework: assign with attachments, filter, submission tracking per student, teacher feedback, overdue highlighting.
- Academics additions: grading scale (add, delete) and calendar and holidays. Grading drives all grades shown.
- Student and Parent demo roles see their own timetable, attendance, homework and results. Demo mapping: both see Aarav Patil (s1). A student cannot open another student's report card.
- Routes are now code-split per module.

## Phase 4: Finance and staff (approved)
- Fees: collection with installments (3 per year), concessions (%), flat discounts, optional fees (transport), late-fee rules (per day, grace, cap, waive), receipts (printable), payment records with delete, pending fees with simulated reminders, fee categories and class-wise structures, reports (totals, monthly chart, class-wise). Parents see their child's fees read-only.
- Staff: directory with search and filters, add/edit/delete, profile with leave history and documents. The 10 teachers are now real staff records, so class-teacher and subject-teacher pickers use the Staff module.
- HR: employee attendance (reuses attendance sheets), leave applications with balances (Casual 12, Sick 10, Earned 15, Unpaid), approve/reject (reason required to reject), HR report.
- Payroll: salary structures, monthly payroll (draft preview, confirm and process), salary slips (printable), history, reports. Unpaid approved leave reduces pay (loss of pay = gross / 26 per day).
- Roles: Accountant has Fees; HR Manager has Staff, HR and Payroll; Principal can view Staff.

## Phase 5: School facility modules (approved)
- Library: catalog (add/edit/delete, categories, availability by copies on loan), issue and return (14-day loans, borrowing limits: 2 students, 4 staff), overdue list with fine (₹2 per day), student borrowing records, reports.
- Transport: vehicles (insurance and fitness expiry warnings), drivers (licence expiry), routes with ordered stops and pickup times, student allocation with seat-capacity and maintenance checks, utilisation and revenue report.
- Hostel: hostels and rooms, allocation (gender-matched, bed-capacity checked), night roll-call attendance, monthly charges per resident.
- Certificates: bonafide, study, transfer, character and custom certificates with live preview, numbered history, printable certificate page. Issuing a transfer certificate can mark the student as Transferred.
- Communication: announcements, notices, circulars, events (audience-targeted, pinned), and a message log for parents, teachers and students. The header notification panel now shows the latest announcements for the signed-in role.
- Roles: Librarian has Library; Principal and Admin have Transport, Hostel and Certificates; Teacher, Parent and Student have read access to announcements.

## Phase 6: Reports and SaaS administration (approved)
- Reports and analytics: analytics overview plus 9 reports (students, admissions, attendance, examinations, fees, staff, payroll, library, transport), each with headline figures, sortable table, CSV export and print. Reports are role-limited: admin all, principal all except fees and payroll, accountant fees only.
- Live dashboards: the Institution Admin and Principal dashboard, and the Accountant, HR, Librarian, Teacher, Parent and Student summaries now read live demo data instead of static samples.
- Super Admin: platform dashboard (MRR, ARR, renewals due), institutions (add, edit, delete, details, suspend and reactivate), plans (add, edit, retire, delete) and subscription management (renew, change plan with student-limit check), platform analytics, platform settings.
- School settings: profile and logo (feeds the header and printed documents), academic setup (timings, working days, terms), class defaults (default section seats, applied to new sections), grading, notification preferences, users and roles, general (date format, reset demo data).
- Promotion rules (deferred from Phase 2): configurable attendance, score and failed-subject rules, an eligibility table with reasons, and bulk promotion of eligible students.
- Parent "My children" page.
- Every menu item for every role now leads to a working page.

## Phase 7: Final quality and optimization (complete, awaiting approval)
- Real-browser QA (Playwright + axe-core) across 9 roles, 67 routes and 3 screen sizes. Scripts are in `qa/`; results in `QA_REPORT.md`.
- Accessibility: contrast-safe colour tokens, labelled and keyboard-focusable scroll regions, dialog focus trap, hidden closed mobile menu, skip link, heading and landmark fixes.
- Responsive: fixed a page-widening bug that made many pages scroll sideways on phones.
- Resilience: error boundary on every route, recovery screen, and damaged-storage protection.
- Performance: shared libraries split into cacheable files; charts load after the page.
- Fake controls removed: real global search, real Help dialog, honest academic-year selector.
- Documentation: README, QA_REPORT, architecture and progress notes.
- Checks: 80 tests, `tsc`, build, and lint (0 errors) all pass.

## Project status
All seven phases are complete. Every menu item for every role leads to a working page. Remaining gaps are listed in README.md under "Deliberate differences" and "Before using this for a real school".

## Not yet built
Nothing from the seven phases. See README.md for deliberate differences and what a real deployment would need. Promotion rules (Academic Management) are scheduled with Phase 6. Parent "My children" is scheduled with Phase 6. shadcn/ui is not installed yet; primitives are hand-built with `class-variance-authority` and can be swapped in per component later.

## Known notes
- Everything is demo or mock data. No backend, no real authentication, no real payments.

- Teachers used for class-teacher and subject allocation are a fixed mock list until the Staff module (Phase 4).
- The attendance tab on a student profile (Phase 2) still shows sample data; the Attendance module has the real records.
- Uploaded documents store file names only; photos are stored as data URLs (1 MB limit) in localStorage.
- The demo role guard hides pages in the UI only; it is not access control.
- Attendance, marks, timetable and homework are seeded relative to today's date the first time you open each module, then persist. Use the browser's Clear site data to reseed.
- Holiday dates in the calendar are sample entries.
- Fee payments, receipts, reminders and payroll are SIMULATED. Nothing is paid, sent or verified, and receipts and slips say so.
- Payroll maths is a simplified model (PF % of basic, flat professional tax and TDS, loss of pay on unpaid leave). It is not statutory-compliant payroll.
- Fee due dates are fixed at 10 Jul 2026, 10 Oct 2026 and 10 Jan 2027, and the fee year is 2026-27.
- Messages and announcements are logged and shown inside the app only. No SMS, email or push notification is sent.
- Hostel charges are shown per resident but are not linked to the Fees module (no collection or receipts for hostel fees yet).
- Library fines are calculated and shown but not collected or added to the student's fee account.
- Certificates are sample documents for the demo and carry no signatures or seals.
- Transport seats are tracked, but the transport fee in the Fees module is still a flat optional category, not tied to the route fee.
- Super Admin data (institutions, plans, MRR) is sample data. The demo shows one school's data, so platform figures are not derived from it. Renewals, plan changes and the maintenance switch are simulated.
- The dashboard's separate "Monthly revenue" chart is covered by the monthly fee collection chart.
- Users and roles settings are demo records. They do not change who can sign in.
- The date format preference is saved but most screens still show dates as dd MMM yyyy.
- Notification preferences are saved but nothing is sent.
- Parent and Student pages show one demo child (Aarav Patil); "My children" lists all children linked to the demo parent.
