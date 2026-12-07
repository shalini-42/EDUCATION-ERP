import { lazy, Suspense, useState, type ReactElement } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { Tabs } from '@/components/common/Controls'
import { useAuth } from '@/features/auth/AuthContext'
import { AdmissionsReport, AttendanceReport, ExamsReport, FeesReport, LibraryReport, PayrollReport, StaffReport, StudentsReport, TransportReport } from './reports'
import type { Role } from '@/types/roles'

const OverviewTab = lazy(() => import('./OverviewTab').then((m) => ({ default: m.OverviewTab })))

const catalog: { value: string; label: string; roles: Role[]; render: () => ReactElement }[] = [
  { value: 'overview', label: 'Analytics overview', roles: ['institution_admin', 'principal'], render: () => <OverviewTab /> },
  { value: 'students', label: 'Students', roles: ['institution_admin', 'principal'], render: () => <StudentsReport /> },
  { value: 'admissions', label: 'Admissions', roles: ['institution_admin', 'principal'], render: () => <AdmissionsReport /> },
  { value: 'attendance', label: 'Attendance', roles: ['institution_admin', 'principal'], render: () => <AttendanceReport /> },
  { value: 'exams', label: 'Examinations', roles: ['institution_admin', 'principal'], render: () => <ExamsReport /> },
  { value: 'fees', label: 'Fees', roles: ['institution_admin', 'accountant'], render: () => <FeesReport /> },
  { value: 'staff', label: 'Staff', roles: ['institution_admin', 'principal'], render: () => <StaffReport /> },
  { value: 'payroll', label: 'Payroll', roles: ['institution_admin'], render: () => <PayrollReport /> },
  { value: 'library', label: 'Library', roles: ['institution_admin', 'principal'], render: () => <LibraryReport /> },
  { value: 'transport', label: 'Transport', roles: ['institution_admin', 'principal'], render: () => <TransportReport /> },
]

export function ReportsPage() {
  const { user } = useAuth()
  const available = catalog.filter((c) => c.roles.includes(user!.role))
  const [tab, setTab] = useState(available[0].value)
  const active = available.find((c) => c.value === tab) ?? available[0]
  return (
    <>
      <PageHeader title="Reports and analytics" description="Export any report as CSV, or print it. Figures reflect the demo data in this browser." />
      <div className="print:hidden"><Tabs value={active.value} onChange={setTab} tabs={available.map((c) => ({ value: c.value, label: c.label }))} /></div>
      <Suspense fallback={<p role="status" className="p-6 text-sm text-muted">Loading report…</p>}>{active.render()}</Suspense>
    </>
  )
}
