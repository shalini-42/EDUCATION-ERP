import { useMemo, useState } from 'react'
import { SelectField } from '@/components/ui/Input'
import { formatINR } from '@/lib/utils'
import { issueStatus } from '@/lib/library'
import { tally, statusesFor } from '@/features/attendance/attendanceUtils'
import { computeResults } from '@/features/examinations/results'
import { useFeeBook } from '@/features/fees/useFeeBook'
import { useAdmissions, useAttendance, useBooks, useClassLookup, useDrivers, useExams, useGrading, useIssues, useLibraryCategories, useMarks, usePayroll, useRoutes, useStaff, useStudents, useTransportAllocs, useVehicles } from '@/hooks/useSchoolData'
import { ReportView } from './ReportView'

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '—')

export function StudentsReport() {
  const { records: students } = useStudents(); const { classes } = useClassLookup()
  const rows = classes.map((c) => { const s = students.filter((x) => x.classId === c.id); return { id: c.id, name: c.name, total: s.length, boys: s.filter((x) => x.gender === 'Male').length, girls: s.filter((x) => x.gender === 'Female').length, active: s.filter((x) => x.status === 'Active').length } }).filter((r) => r.total > 0)
  return <ReportView title="Student report" description="Strength by class, with gender split and status." stats={[{ label: 'Total students', value: String(students.length) }, { label: 'Active', value: String(students.filter((s) => s.status === 'Active').length) }, { label: 'Transferred', value: String(students.filter((s) => s.status === 'Transferred').length) }, { label: 'Girls', value: pct(students.filter((s) => s.gender === 'Female').length, students.length) }]}
    rows={rows} columns={[{ key: 'n', header: 'Class', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 't', header: 'Students', sortValue: (r) => r.total, render: (r) => r.total }, { key: 'b', header: 'Boys', render: (r) => r.boys }, { key: 'g', header: 'Girls', render: (r) => r.girls }, { key: 'a', header: 'Active', render: (r) => r.active }]}
    csvName="student-report.csv" csv={rows.map((r) => ({ Class: r.name, Students: r.total, Boys: r.boys, Girls: r.girls, Active: r.active }))} />
}

export function AdmissionsReport() {
  const { records } = useAdmissions()
  const names = [...new Set(records.map((r) => r.classApplied))]
  const rows = names.map((n) => { const x = records.filter((r) => r.classApplied === n); return { id: n, name: n, total: x.length, approved: x.filter((r) => r.status === 'Approved').length, enrolled: x.filter((r) => r.status === 'Enrolled').length, rejected: x.filter((r) => r.status === 'Rejected').length } })
  return <ReportView title="Admission report" description="Applications and enquiries by class applied for." stats={[{ label: 'Total', value: String(records.length) }, { label: 'Enrolled', value: String(records.filter((r) => r.status === 'Enrolled').length) }, { label: 'Rejected', value: String(records.filter((r) => r.status === 'Rejected').length) }, { label: 'Conversion', value: pct(records.filter((r) => r.status === 'Enrolled').length, records.length) }]}
    rows={rows} columns={[{ key: 'n', header: 'Class applied', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 't', header: 'Total', sortValue: (r) => r.total, render: (r) => r.total }, { key: 'a', header: 'Approved', render: (r) => r.approved }, { key: 'e', header: 'Enrolled', render: (r) => r.enrolled }, { key: 'r', header: 'Rejected', render: (r) => r.rejected }]}
    csvName="admission-report.csv" csv={rows.map((r) => ({ Class: r.name, Total: r.total, Approved: r.approved, Enrolled: r.enrolled, Rejected: r.rejected }))} />
}

export function AttendanceReport() {
  const { records: sheets } = useAttendance(); const { records: students } = useStudents(); const { classes } = useClassLookup()
  const rows = classes.flatMap((c) => c.sections.map((s) => { const roster = students.filter((x) => x.sectionId === s.id && x.status === 'Active'); const t = tally(roster.flatMap((x) => statusesFor(sheets.filter((sh) => sh.scopeId === s.id), x.id))); return { id: s.id, name: `${c.name}-${s.name}`, students: roster.length, ...t } })).filter((r) => r.total > 0)
  const overall = rows.reduce((n, r) => ({ attended: n.attended + r.Present + r.Late, total: n.total + r.total }), { attended: 0, total: 0 })
  return <ReportView title="Attendance report" description="Student attendance by section over the recorded days. Late counts as attended." stats={[{ label: 'Overall attendance', value: pct(overall.attended, overall.total) }, { label: 'Sections reported', value: String(rows.length) }, { label: 'Absences', value: String(rows.reduce((n, r) => n + r.Absent, 0)) }, { label: 'On leave', value: String(rows.reduce((n, r) => n + r.Leave, 0)) }]}
    rows={rows} columns={[{ key: 'n', header: 'Section', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 's', header: 'Students', render: (r) => r.students }, { key: 'a', header: 'Absent', sortValue: (r) => r.Absent, render: (r) => r.Absent }, { key: 'l', header: 'Late', render: (r) => r.Late }, { key: 'p', header: 'Attendance', sortValue: (r) => r.percent, render: (r) => `${r.percent}%` }]}
    csvName="attendance-report.csv" csv={rows.map((r) => ({ Section: r.name, Students: r.students, Absent: r.Absent, Late: r.Late, Leave: r.Leave, 'Attendance %': r.percent }))} />
}

export function ExamsReport() {
  const { records: exams } = useExams(); const { records: marks } = useMarks(); const { records: bands } = useGrading(); const { records: students } = useStudents(); const { classes } = useClassLookup()
  const [examId, setExamId] = useState('x1')
  const exam = exams.find((e) => e.id === examId) ?? exams[0]
  const rows = useMemo(() => !exam ? [] : classes.flatMap((c) => c.sections.map((s) => { const res = computeResults(exam, students.filter((x) => x.sectionId === s.id && x.status === 'Active'), marks, bands); return { id: s.id, name: `${c.name}-${s.name}`, count: res.length, avg: res.length ? Math.round((res.reduce((n, r) => n + r.percent, 0) / res.length) * 10) / 10 : 0, pass: res.filter((r) => r.passed).length, topper: res[0]?.student.name ?? '—' } })).filter((r) => r.count > 0), [exam, classes, students, marks, bands])
  const total = rows.reduce((n, r) => n + r.count, 0)
  return <ReportView title="Examination report" description="Average percentage, pass rate and topper by section." controls={<div className="w-60"><SelectField label="Examination" value={exam?.id ?? ''} onChange={(e) => setExamId(e.target.value)} options={exams.map((e) => ({ value: e.id, label: e.name }))} /></div>}
    stats={[{ label: 'Students assessed', value: String(total) }, { label: 'Average', value: total ? `${Math.round((rows.reduce((n, r) => n + r.avg * r.count, 0) / total) * 10) / 10}%` : '—' }, { label: 'Pass rate', value: pct(rows.reduce((n, r) => n + r.pass, 0), total) }, { label: 'Sections', value: String(rows.length) }]}
    rows={rows} columns={[{ key: 'n', header: 'Section', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 'c', header: 'Assessed', render: (r) => r.count }, { key: 'a', header: 'Average', sortValue: (r) => r.avg, render: (r) => `${r.avg}%` }, { key: 'p', header: 'Pass rate', sortValue: (r) => r.pass / r.count, render: (r) => pct(r.pass, r.count) }, { key: 't', header: 'Topper', render: (r) => r.topper }]}
    csvName="examination-report.csv" csv={rows.map((r) => ({ Section: r.name, Assessed: r.count, 'Average %': r.avg, Passed: r.pass, Topper: r.topper }))} />
}

export function FeesReport() {
  const { rows: book } = useFeeBook(); const { classes } = useClassLookup()
  const rows = classes.map((c) => { const r = book.filter((x) => x.student.classId === c.id); const net = r.reduce((n, x) => n + x.summary.net, 0); const paid = r.reduce((n, x) => n + x.summary.paid, 0); return { id: c.id, name: c.name, students: r.length, net, paid, pending: net - paid, overdue: r.filter((x) => x.summary.status === 'Overdue').length } }).filter((r) => r.students > 0)
  const net = rows.reduce((n, r) => n + r.net, 0); const paid = rows.reduce((n, r) => n + r.paid, 0)
  return <ReportView title="Fee report" description="Payable, collected and pending fees by class. Payments are simulated." stats={[{ label: 'Payable', value: formatINR(net) }, { label: 'Collected', value: formatINR(paid) }, { label: 'Pending', value: formatINR(net - paid) }, { label: 'Students overdue', value: String(rows.reduce((n, r) => n + r.overdue, 0)) }]}
    rows={rows} columns={[{ key: 'n', header: 'Class', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 's', header: 'Students', render: (r) => r.students }, { key: 'p', header: 'Payable', sortValue: (r) => r.net, render: (r) => formatINR(r.net) }, { key: 'c', header: 'Collected', sortValue: (r) => r.paid, render: (r) => formatINR(r.paid) }, { key: 'pe', header: 'Pending', sortValue: (r) => r.pending, render: (r) => formatINR(r.pending) }, { key: 'o', header: 'Overdue', render: (r) => r.overdue }]}
    csvName="fee-report.csv" csv={rows.map((r) => ({ Class: r.name, Students: r.students, Payable: r.net, Collected: r.paid, Pending: r.pending, Overdue: r.overdue }))} />
}

export function StaffReport() {
  const { records: staff } = useStaff()
  const depts = [...new Set(staff.map((s) => s.department))]
  const rows = depts.map((d) => { const x = staff.filter((s) => s.department === d); return { id: d, name: d, total: x.length, active: x.filter((s) => s.status === 'Active').length, leave: x.filter((s) => s.status === 'On Leave').length, resigned: x.filter((s) => s.status === 'Resigned').length } })
  return <ReportView title="Staff report" description="Headcount and status by department." stats={[{ label: 'Total staff', value: String(staff.length) }, { label: 'Active', value: String(staff.filter((s) => s.status === 'Active').length) }, { label: 'On leave', value: String(staff.filter((s) => s.status === 'On Leave').length) }, { label: 'Teaching share', value: pct(staff.filter((s) => s.department === 'Teaching').length, staff.length) }]}
    rows={rows} columns={[{ key: 'n', header: 'Department', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 't', header: 'Total', sortValue: (r) => r.total, render: (r) => r.total }, { key: 'a', header: 'Active', render: (r) => r.active }, { key: 'l', header: 'On leave', render: (r) => r.leave }, { key: 'r', header: 'Resigned', render: (r) => r.resigned }]}
    csvName="staff-report.csv" csv={rows.map((r) => ({ Department: r.name, Total: r.total, Active: r.active, 'On leave': r.leave, Resigned: r.resigned }))} />
}

export function PayrollReport() {
  const { records } = usePayroll()
  const months = [...new Set(records.filter((r) => r.status === 'Processed').map((r) => r.month))].sort().reverse()
  const rows = months.map((m) => { const x = records.filter((r) => r.month === m && r.status === 'Processed'); return { id: m, name: m, staff: x.length, gross: x.reduce((n, r) => n + r.gross, 0), ded: x.reduce((n, r) => n + r.totalDeductions, 0), net: x.reduce((n, r) => n + r.net, 0) } })
  return <ReportView title="Payroll report" description="Processed (simulated) payroll by month." stats={[{ label: 'Months processed', value: String(rows.length) }, { label: 'Latest net pay', value: rows[0] ? formatINR(rows[0].net) : '—' }, { label: 'Latest gross', value: rows[0] ? formatINR(rows[0].gross) : '—' }, { label: 'Latest staff paid', value: rows[0] ? String(rows[0].staff) : '—' }]}
    rows={rows} columns={[{ key: 'm', header: 'Month', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 's', header: 'Staff', render: (r) => r.staff }, { key: 'g', header: 'Gross', render: (r) => formatINR(r.gross) }, { key: 'd', header: 'Deductions', render: (r) => formatINR(r.ded) }, { key: 'n', header: 'Net pay', sortValue: (r) => r.net, render: (r) => formatINR(r.net) }]}
    csvName="payroll-report.csv" csv={rows.map((r) => ({ Month: r.name, Staff: r.staff, Gross: r.gross, Deductions: r.ded, Net: r.net }))} />
}

export function LibraryReport() {
  const { records: books } = useBooks(); const { records: issues } = useIssues(); const { records: cats } = useLibraryCategories()
  const rows = cats.map((c) => { const b = books.filter((x) => x.categoryId === c.id); const loans = issues.filter((i) => b.some((x) => x.id === i.bookId)); return { id: c.id, name: c.name, titles: b.length, copies: b.reduce((n, x) => n + x.copies, 0), loans: loans.length, overdue: loans.filter((i) => issueStatus(i) === 'Overdue').length } })
  return <ReportView title="Library report" description="Collection and lending by category." stats={[{ label: 'Titles', value: String(books.length) }, { label: 'On loan', value: String(issues.filter((i) => !i.returnedOn).length) }, { label: 'Overdue', value: String(issues.filter((i) => issueStatus(i) === 'Overdue').length) }, { label: 'Total loans', value: String(issues.length) }]}
    rows={rows} columns={[{ key: 'n', header: 'Category', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 't', header: 'Titles', render: (r) => r.titles }, { key: 'c', header: 'Copies', render: (r) => r.copies }, { key: 'l', header: 'Loans', sortValue: (r) => r.loans, render: (r) => r.loans }, { key: 'o', header: 'Overdue', render: (r) => r.overdue }]}
    csvName="library-report.csv" csv={rows.map((r) => ({ Category: r.name, Titles: r.titles, Copies: r.copies, Loans: r.loans, Overdue: r.overdue }))} />
}

export function TransportReport() {
  const { records: routes } = useRoutes(); const { records: vehicles } = useVehicles(); const { records: allocs } = useTransportAllocs(); const { records: drivers } = useDrivers()
  const rows = routes.map((r) => { const v = vehicles.find((x) => x.id === r.vehicleId); const n = allocs.filter((a) => a.routeId === r.id).length; return { id: r.id, name: r.name, vehicle: v?.regNo ?? '—', driver: drivers.find((d) => d.id === v?.driverId)?.name ?? '—', students: n, seats: v?.capacity ?? 0, revenue: n * r.monthlyFee } })
  return <ReportView title="Transport report" description="Routes, vehicles and seat use." stats={[{ label: 'Routes', value: String(routes.length) }, { label: 'Students using transport', value: String(allocs.length) }, { label: 'Vehicles active', value: String(vehicles.filter((v) => v.status === 'Active').length) }, { label: 'Monthly revenue', value: formatINR(rows.reduce((n, r) => n + r.revenue, 0)) }]}
    rows={rows} columns={[{ key: 'n', header: 'Route', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 'v', header: 'Vehicle', render: (r) => r.vehicle }, { key: 'd', header: 'Driver', render: (r) => r.driver }, { key: 's', header: 'Students / seats', render: (r) => `${r.students} / ${r.seats}` }, { key: 'r', header: 'Monthly revenue', sortValue: (r) => r.revenue, render: (r) => formatINR(r.revenue) }]}
    csvName="transport-report.csv" csv={rows.map((r) => ({ Route: r.name, Vehicle: r.vehicle, Driver: r.driver, Students: r.students, Seats: r.seats, 'Monthly revenue': r.revenue }))} />
}
