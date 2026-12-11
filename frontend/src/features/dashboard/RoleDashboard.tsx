import { format, isBefore, parseISO, startOfDay } from 'date-fns'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/ui/Card'
import { roleLabels } from '@/mocks/users'
import { formatINR } from '@/lib/utils'
import { issueStatus } from '@/lib/library'
import { useAuth } from '@/features/auth/AuthContext'
import { useAttendance, useBooks, useClasses, useHomework, useIssues, useLearner, useLeave, useMarks, usePayroll, useStaff, useSubmissions, useTimetable } from '@/hooks/useSchoolData'
import { tally } from '@/features/attendance/attendanceUtils'
import { useFeeBook } from '@/features/fees/useFeeBook'
import { computeResults } from '@/features/examinations/results'
import { useExams, useGrading, useStudents } from '@/hooks/useSchoolData'
import type { Role } from '@/types/roles'

type Item = { label: string; value: string }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function useSummary(role: Role): { title: string; items: Item[] } {
  const book = useFeeBook()
  const { records: staff } = useStaff(); const { records: leave } = useLeave(); const { records: payroll } = usePayroll()
  const { records: books } = useBooks(); const { records: issues } = useIssues()
  const { student } = useLearner(); const { records: sheets } = useAttendance(); const { records: homework } = useHomework(); const { records: subs } = useSubmissions()
  const { records: marks } = useMarks(); const { records: exams } = useExams(); const { records: bands } = useGrading(); const { records: students } = useStudents()
  const { records: timetable } = useTimetable(); const { records: classes } = useClasses()
  const today = format(new Date(), 'yyyy-MM-dd')

  if (role === 'accountant') {
    const month = format(new Date(), 'yyyy-MM'); const payments = book.payments
    return { title: 'Fee desk', items: [
      { label: 'Collected this month', value: formatINR(payments.filter((p) => p.date.startsWith(month)).reduce((n, p) => n + p.amount + p.lateFee, 0)) },
      { label: 'Pending balance', value: formatINR(book.rows.reduce((n, r) => n + r.summary.pending, 0)) },
      { label: 'Receipts today', value: String(payments.filter((p) => p.date === today).length) },
      { label: 'Overdue students', value: String(book.rows.filter((r) => r.summary.status === 'Overdue').length) },
    ] }
  }
  if (role === 'hr_manager') {
    const month = format(new Date(), 'yyyy-MM')
    return { title: 'People desk', items: [
      { label: 'Active staff', value: String(staff.filter((s) => s.status === 'Active').length) },
      { label: 'Leave requests awaiting', value: String(leave.filter((l) => l.status === 'Pending').length) },
      { label: 'Payroll this month', value: payroll.some((p) => p.month === month && p.status === 'Processed') ? 'Processed' : 'Not processed' },
      { label: 'Staff on leave', value: String(staff.filter((s) => s.status === 'On Leave').length) },
    ] }
  }
  if (role === 'librarian') {
    const active = issues.filter((i) => !i.returnedOn)
    return { title: 'Library desk', items: [
      { label: 'Titles', value: String(books.length) }, { label: 'Books on loan', value: String(active.length) },
      { label: 'Due today', value: String(active.filter((i) => i.dueDate === today).length) }, { label: 'Overdue', value: String(issues.filter((i) => issueStatus(i) === 'Overdue').length) },
    ] }
  }
  if (role === 'teacher') {
    const mine = 't1' // demo mapping: Meera Joshi
    const todayName = DAYS[new Date().getDay()]
    const homeworkMine = homework.filter((h) => h.teacherId === mine)
    const toReview = subs.filter((s) => homeworkMine.some((h) => h.id === s.homeworkId) && s.status !== 'Pending' && !s.feedback).length
    return { title: 'Your day', items: [
      { label: 'Periods today', value: String(timetable.filter((t) => t.teacherId === mine && t.day === todayName).length) },
      { label: 'Classes as class teacher', value: String(classes.flatMap((c) => c.sections).filter((s) => s.teacherId === mine).length) },
      { label: 'Homework set', value: String(homeworkMine.length) }, { label: 'Submissions awaiting feedback', value: String(toReview) },
    ] }
  }
  if (role === 'parent' || role === 'student') {
    if (!student) return { title: 'Loading', items: [] }
    const mineSheets = sheets.filter((s) => s.scopeId === student.sectionId && student.id in s.entries)
    const att = tally(mineSheets.map((s) => s.entries[student.id]))
    const exam = exams.find((e) => e.id === 'x1'); const res = exam ? computeResults(exam, students.filter((s) => s.sectionId === student.sectionId), marks, bands).find((r) => r.student.id === student.id) : undefined
    const row = book.rows.find((r) => r.student.id === student.id)
    const open = homework.filter((h) => h.sectionId === student.sectionId && !isBefore(parseISO(h.dueDate), startOfDay(new Date())) && (subs.find((x) => x.id === `${h.id}_${student.id}`)?.status ?? 'Pending') === 'Pending').length
    const items: Item[] = [{ label: 'Attendance', value: att.total ? `${att.percent}%` : 'No data' }, { label: exam ? `${exam.name} result` : 'Latest result', value: res ? `${res.percent}% (${res.grade})` : 'Not available' }, { label: 'Homework pending', value: String(open) }]
    if (role === 'parent') items.splice(2, 0, { label: 'Fee pending', value: row ? formatINR(row.summary.pending) : '—' })
    return { title: student.name, items }
  }
  return { title: 'Overview', items: [] }
}

export function RoleDashboard() {
  const { user } = useAuth()
  const summary = useSummary(user!.role)
  return (
    <>
      <PageHeader title={`${roleLabels[user!.role]} dashboard`} description={`Welcome, ${user!.name}. Figures come from the demo data in this browser.`} />
      <Card tone="accent" className="p-5 sm:p-6">
        <h2 className="text-base font-bold">{summary.title}</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{summary.items.map((i) => <div key={i.label} className="rounded-xl bg-ice p-4"><dt className="text-sm text-muted">{i.label}</dt><dd className="mt-1 text-xl font-extrabold text-royal-deep">{i.value}</dd></div>)}</dl>
      </Card>
    </>
  )
}
