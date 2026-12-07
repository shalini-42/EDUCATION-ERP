# EDUCORE ERP: Smart School Management. Simplified.

A front-end demo of a school management ERP for Indian schools, built with React, Vite and TypeScript. It has nine role-based experiences and 20+ modules, a glossy white and royal-blue design, and realistic sample data.

> **This is a demo, not a production system.** There is no backend. All data is sample data stored in the browser (localStorage). Sign-in is a role picker, not secure authentication. Payments, payroll, messages, notifications and subscriptions are simulated, and the screens say so.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Run it (Windows PowerShell)

```powershell
cd D:\EDUCORE_ERP\frontend
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173) and pick a role on the sign-in screen.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production into `dist` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm test` | Run the Vitest suite (80 tests) |
| `npm run lint` | Run oxlint |

Browser QA (responsive layout, accessibility, end-to-end flows, performance) is in `qa/`. See `qa/README.md`.

## Demo roles

| Role | Good for seeing |
| --- | --- |
| Institution Admin | Everything in the school: admissions, students, fees, HR, payroll, library, transport, hostel, reports, settings |
| Principal | School-wide view, reports, attendance, examinations (no finance or settings) |
| Teacher | Classes, attendance, homework, marks entry, timetable, announcements |
| Accountant | Fee collection, receipts, pending fees, fee report |
| HR Manager | Staff, leave, employee attendance, payroll |
| Librarian | Catalog, issue and return, overdue books |
| Parent | Children, attendance, results, fees, homework, announcements (shows the demo child Aarav Patil) |
| Student | Timetable, attendance, homework, results, announcements (Aarav Patil) |
| Super Admin | Institutions, plans and subscriptions, platform analytics and settings |

To start over, open **Settings, General, Reset demo data** as Institution Admin.

## Project layout

```
src/
  app/            App, route table (lazy-loaded), providers
  components/     ui primitives, common pieces, layout shell, tables, dialogs, forms, charts
  features/       one folder per module (students, fees, payroll, library, super-admin, ...)
  hooks/          shared hooks, including useSchoolData (all data hooks)
  lib/            pure logic: fees, payroll, grading, library, certificates, platform, navigation
  mocks/          sample data, kept apart from components
  services/       repository adapter (localStorage today, REST later) and Axios client stub
  types/          shared TypeScript types
  validations/    Zod schemas
  styles/         Tailwind v4 theme tokens and glossy utilities
  test/           Vitest tests
qa/               Playwright + axe-core browser checks
```

See `FRONTEND_ARCHITECTURE.md` for the data flow and conventions, and `PROJECT_PROGRESS.md` for what each phase delivered.

## Connecting a real backend later

Pages talk to hooks, hooks talk to a `Repository<T>` interface, and the only implementation today is `services/adapters/localRepository.ts`. To go live:

1. Implement the same interface with Axios in `services/adapters/` (the client stub is `services/api/client.ts`; set `VITE_API_URL`).
2. Swap it in `services/school.ts`.
3. Replace the demo sign-in in `features/auth` with real authentication, and enforce permissions on the server. The role checks in this app only hide pages and are not access control.

## Deliberate differences from the original brief

- **shadcn/ui is not used.** The primitives (Button, Card, inputs, modals, tables) are hand-built with `class-variance-authority` to the same design. They can be swapped for shadcn components one at a time.
- **Framer Motion is installed but not used.** Transitions are CSS only, to keep motion light.
- **Axios is prepared but not called**, because there is no backend.
- **Dates use the browser's native date input** as the DatePicker.
- **Tables scroll sideways on small screens** instead of turning into card lists.
- **Report export is CSV and Print.** PDF and Excel export are not built.
- **Accent colours were darkened for text.** The brand green, amber and red fail WCAG AA contrast as text, so `-ink` and `-solid` variants are used where they carry text. See `src/styles/index.css`.

## Before using this for a real school

This demo would need, at minimum: a backend and database; real authentication and server-side authorization; a payment gateway and reconciliation; real SMS, email and push delivery; statutory payroll rules (PF, ESI, TDS, professional tax) reviewed by a professional; data-protection controls for student records, including children's data; audit logging and backups.
