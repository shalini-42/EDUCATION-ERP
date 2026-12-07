import { createBrowserRouter } from 'react-router-dom'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { LoginPage } from '@/features/auth/LoginPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { ProfilePage } from '@/features/auth/ProfilePage'
import { NotFoundPage } from '@/features/auth/NotFoundPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { RequireRole } from '@/features/auth/RequireRole'
import { RouteError } from '@/components/common/ErrorState'
import { AppShell } from '@/layouts/AppShell'
import { HomePage } from '@/features/home/HomePage'

/** Each module loads as its own chunk the first time it is opened. */
const lazyPage = (load: () => Promise<React.ComponentType>) => async () => ({ Component: await load() })

const children = [
  { path: '/login', element: <LoginPage /> },
  { path: '/signup', element: <SignupPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/profile', element: <ProfilePage /> },
          {
            element: <RequireRole allow={['institution_admin', 'principal']} />,
            children: [
              { path: '/admissions', lazy: lazyPage(() => import('@/features/admissions/AdmissionsPage').then((m) => m.AdmissionsPage)) },
              { path: '/students', lazy: lazyPage(() => import('@/features/students/StudentsPage').then((m) => m.StudentsPage)) },
              { path: '/students/:id', lazy: lazyPage(() => import('@/features/students/StudentProfilePage').then((m) => m.StudentProfilePage)) },
              { path: '/parents', lazy: lazyPage(() => import('@/features/parents/ParentsPage').then((m) => m.ParentsPage)) },
              { path: '/parents/:id', lazy: lazyPage(() => import('@/features/parents/ParentProfilePage').then((m) => m.ParentProfilePage)) },
              { path: '/academics', lazy: lazyPage(() => import('@/features/academics/AcademicsPage').then((m) => m.AcademicsPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal', 'teacher', 'student', 'parent']} />,
            children: [
              { path: '/attendance', lazy: lazyPage(() => import('@/features/attendance/AttendancePage').then((m) => m.AttendancePage)) },
              { path: '/examinations', lazy: lazyPage(() => import('@/features/examinations/ExaminationsPage').then((m) => m.ExaminationsPage)) },
              { path: '/examinations/report/:examId/:studentId', lazy: lazyPage(() => import('@/features/examinations/ReportCardPage').then((m) => m.ReportCardPage)) },
              { path: '/timetable', lazy: lazyPage(() => import('@/features/timetable/TimetablePage').then((m) => m.TimetablePage)) },
              { path: '/homework', lazy: lazyPage(() => import('@/features/homework/HomeworkPage').then((m) => m.HomeworkPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal', 'hr_manager']} />,
            children: [
              { path: '/staff', lazy: lazyPage(() => import('@/features/staff/StaffPage').then((m) => m.StaffPage)) },
              { path: '/staff/:id', lazy: lazyPage(() => import('@/features/staff/StaffProfilePage').then((m) => m.StaffProfilePage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'hr_manager']} />,
            children: [
              { path: '/hr', lazy: lazyPage(() => import('@/features/hr/HrPage').then((m) => m.HrPage)) },
              { path: '/payroll', lazy: lazyPage(() => import('@/features/payroll/PayrollPage').then((m) => m.PayrollPage)) },
              { path: '/payroll/slip/:id', lazy: lazyPage(() => import('@/features/payroll/SalarySlipPage').then((m) => m.SalarySlipPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'accountant', 'parent']} />,
            children: [
              { path: '/fees', lazy: lazyPage(() => import('@/features/fees/FeesPage').then((m) => m.FeesPage)) },
              { path: '/fees/receipt/:id', lazy: lazyPage(() => import('@/features/fees/ReceiptPage').then((m) => m.ReceiptPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal', 'librarian']} />,
            children: [
              { path: '/library', lazy: lazyPage(() => import('@/features/library/LibraryPage').then((m) => m.LibraryPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal']} />,
            children: [
              { path: '/transport', lazy: lazyPage(() => import('@/features/transport/TransportPage').then((m) => m.TransportPage)) },
              { path: '/hostel', lazy: lazyPage(() => import('@/features/hostel/HostelPage').then((m) => m.HostelPage)) },
              { path: '/certificates', lazy: lazyPage(() => import('@/features/certificates/CertificatesPage').then((m) => m.CertificatesPage)) },
              { path: '/certificates/:id', lazy: lazyPage(() => import('@/features/certificates/CertificatesPage').then((m) => m.CertificateViewPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal', 'teacher', 'parent', 'student']} />,
            children: [
              { path: '/communication', lazy: lazyPage(() => import('@/features/communication/CommunicationPage').then((m) => m.CommunicationPage)) },
            ],
          },
          {
            element: <RequireRole allow={['super_admin']} />,
            children: [
              { path: '/institutions', lazy: lazyPage(() => import('@/features/super-admin/InstitutionsPage').then((m) => m.InstitutionsPage)) },
              { path: '/institutions/:id', lazy: lazyPage(() => import('@/features/super-admin/InstitutionDetailPage').then((m) => m.InstitutionDetailPage)) },
              { path: '/plans', lazy: lazyPage(() => import('@/features/super-admin/PlansPage').then((m) => m.PlansPage)) },
              { path: '/platform-analytics', lazy: lazyPage(() => import('@/features/super-admin/PlatformPages').then((m) => m.PlatformAnalyticsPage)) },
              { path: '/platform-settings', lazy: lazyPage(() => import('@/features/super-admin/PlatformPages').then((m) => m.PlatformSettingsPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal', 'accountant']} />,
            children: [
              { path: '/reports', lazy: lazyPage(() => import('@/features/reports/ReportsPage').then((m) => m.ReportsPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin']} />,
            children: [
              { path: '/settings', lazy: lazyPage(() => import('@/features/settings/SettingsPage').then((m) => m.SettingsPage)) },
            ],
          },
          {
            element: <RequireRole allow={['parent']} />,
            children: [
              { path: '/children', lazy: lazyPage(() => import('@/features/children/MyChildrenPage').then((m) => m.MyChildrenPage)) },
            ],
          },
          {
            element: <RequireRole allow={['institution_admin', 'principal', 'teacher']} />,
            children: [
              { path: '/classes', lazy: lazyPage(() => import('@/features/classes/ClassesPage').then((m) => m.ClassesPage)) },
              { path: '/classes/:id', lazy: lazyPage(() => import('@/features/classes/ClassDetailPage').then((m) => m.ClassDetailPage)) },
            ],
          },
        ],
      },
    ],
  },
  { path: '/', element: <HomePage /> },
  { path: '*', element: <NotFoundPage /> },
]

/** Every route sits under one error boundary, so a failed page or chunk shows a recovery screen instead of a blank one. */
export const routes = [{ errorElement: <RouteError />, children }]

export const createAppRouter = () => createBrowserRouter(routes)
