import { format, isBefore, parseISO, startOfDay } from 'date-fns'
import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { BookOpen, Bell, CalendarCheck, ClipboardList, Clock, Hourglass, IndianRupee, Library, NotebookPen, Receipt, School, Sparkles, Users, Wallet, Briefcase, GraduationCap, Megaphone } from 'lucide-react'
import { StatCard } from '@/components/common/StatCard'
import { DashboardHero, EmptyLine, Panel, useAllowedLinks, type QuickAction } from '@/components/common/DashboardParts'
import { StatusBadge } from '@/components/ui/Badge'
import { visibleTo } from '@/lib/communication'
import { PERIODS } from '@/mocks/academic'
import { formatINR } from '@/lib/utils'
import { issueStatus } from '@/lib/library'
import { useAuth } from '@/features/auth/AuthContext'
import { useAnnouncements, useAttendance, useBooks, useClasses, useClassLookup, useHomework, useIssues, useLearner, useLeave, useMarks, usePayroll, useStaff, useSubjects, useSubmissions, useTimetable } from '@/hooks/useSchoolData'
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

const iconFor = (label: string): LucideIcon => {
  if (/attend|present|leave/i.test(label)) return CalendarCheck
  if (/fee|pay|collect|balance|due|pending/i.test(label)) return IndianRupee
  if (/result|exam|marks/i.test(label)) return ClipboardList
  if (/homework|submission/i.test(label)) return NotebookPen
  if (/book|title|loan|overdue/i.test(label)) return Library
  if (/class|period/i.test(label)) return School
  if (/staff|employee/i.test(label)) return Users
  return Sparkles
}

const actionsFor: Record<string, QuickAction[]> = {
  teacher: [{ to: '/attendance', label: 'Mark attendance', icon: CalendarCheck }, { to: '/homework', label: 'Homework', icon: NotebookPen }, { to: '/examinations', label: 'Marks entry', icon: ClipboardList }, { to: '/timetable', label: 'Timetable', icon: Clock }, { to: '/classes', label: 'My classes', icon: School }],
  accountant: [{ to: '/fees', label: 'Collect fees', icon: IndianRupee }, { to: '/fees?tab=pending', label: 'Pending fees', icon: Hourglass }, { to: '/reports', label: 'Reports', icon: Receipt }],
  hr_manager: [{ to: '/staff', label: 'Staff', icon: Briefcase }, { to: '/hr', label: 'Leave and attendance', icon: CalendarCheck }, { to: '/payroll', label: 'Payroll', icon: Wallet }],
  librarian: [{ to: '/library', label: 'Book catalog', icon: Library }, { to: '/library?tab=issue', label: 'Issue and return', icon: BookOpen }, { to: '/library?tab=overdue', label: 'Overdue books', icon: Clock }],
  parent: [{ to: '/children', label: 'My child', icon: GraduationCap }, { to: '/attendance', label: 'Attendance', icon: CalendarCheck }, { to: '/examinations', label: 'Results', icon: ClipboardList }, { to: '/fees', label: 'Fees', icon: IndianRupee }, { to: '/homework', label: 'Homework', icon: NotebookPen }],
  student: [{ to: '/timetable', label: 'Timetable', icon: Clock }, { to: '/attendance', label: 'Attendance', icon: CalendarCheck }, { to: '/homework', label: 'Homework', icon: NotebookPen }, { to: '/examinations', label: 'Results', icon: ClipboardList }],
}
const subtitleFor: Record<string, string> = {
  teacher: 'Your classes, timetable, attendance and marks for today.',
  accountant: 'Fee collection, pending balances and receipts at a glance.',
  hr_manager: 'Staff records, leave requests and payroll in one place.',
  librarian: 'Books on loan, due dates and overdue returns.',
  parent: 'Your child’s attendance, results, fees and school notices.',
  student: 'Your timetable, attendance, homework and results.',
}
const shortDate = (d: string) => { try { return format(parseISO(d), 'dd MMM') } catch { return d } }

export function RoleDashboard() {
  const { user } = useAuth()
  const role = user!.role
  const summary = useSummary(role)
  const { allowed, link } = useAllowedLinks()
  const { student } = useLearner()
  const { records: timetable } = useTimetable(); const { records: subjects } = useSubjects()
  const { records: exams } = useExams(); const { records: announcements } = useAnnouncements()
  const { records: leave } = useLeave(); const { records: staff } = useStaff()
  const { records: books } = useBooks(); const { records: issues } = useIssues()
  const { sectionLabel } = useClassLookup()
  const book = useFeeBook()
  const [now] = useState(() => new Date())
  const todayIso = format(now, 'yyyy-MM-dd')
  const dayKey = DAYS[now.getDay()]

  const mine = role === 'teacher' ? timetable.filter((t) => t.teacherId === 't1' && t.day === dayKey) : student ? timetable.filter((t) => t.sectionId === student.sectionId && t.day === dayKey) : []
  const slots = [...mine].sort((a, b) => a.period - b.period)
  const upcoming = exams.filter((e) => e.endDate >= todayIso).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 3)
  const news = [...visibleTo(announcements, role)].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)).slice(0, 3)
  const showTimetable = role === 'teacher' || role === 'student' || role === 'parent'
  const staffName = (id: string) => staff.find((s) => s.id === id)?.name ?? 'Staff member'

  return (
    <>
      <DashboardHero subtitle={subtitleFor[role] ?? 'Welcome back.'} actions={actionsFor[role]} />
      {summary.items.length > 0 && (
        <section aria-label={summary.title} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary.items.map((i) => <StatCard key={i.label} label={i.label} value={i.value} icon={iconFor(i.label)} hint={i.label === 'Attendance' ? student?.name : undefined} />)}
        </section>
      )}
      <section className="grid gap-4 lg:grid-cols-3">
        {showTimetable && (
          <Panel title={role === 'student' || role === 'parent' ? 'Today’s timetable' : 'Your timetable today'} icon={Clock} tone="primary" to={link('/timetable')} className="lg:col-span-2">
            {slots.length === 0 ? <EmptyLine>No periods are timetabled for {format(now, 'EEEE')}.</EmptyLine> : (
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {slots.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--tone-icon)] text-sm font-bold text-white">{t.period}</span>
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{subjects.find((s) => s.id === t.subjectId)?.name ?? 'Subject'}</p><p className="truncate text-xs text-muted">{PERIODS.find((p) => p.n === t.period)?.time} · {role === 'teacher' ? sectionLabel(t.classId, t.sectionId) : staffName(t.teacherId)} · {t.room}</p></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {role === 'accountant' && (
          <Panel title="Recent receipts" icon={Receipt} tone="peach" to={link('/fees')} className="lg:col-span-2">
            {book.payments.length === 0 ? <EmptyLine>No fee payments recorded yet.</EmptyLine> : (
              <ul className="divide-y divide-[var(--tone-line)]">{[...book.payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5"><div><p className="text-sm font-semibold">{book.rows.find((r) => r.student.id === p.studentId)?.student.name ?? 'Student'}</p><p className="text-xs text-muted">{p.receiptNo} · {shortDate(p.date)}</p></div><span className="text-sm font-bold">{formatINR(p.amount + p.lateFee)}</span></li>
              ))}</ul>
            )}
          </Panel>
        )}
        {role === 'accountant' && (
          <Panel title="Highest pending balances" icon={Hourglass} tone="pink" to={link('/fees?tab=pending')}>
            <ul className="space-y-2">{[...book.rows].filter((r) => r.summary.pending > 0).sort((a, b) => b.summary.pending - a.summary.pending).slice(0, 4).map((r) => <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 px-3 py-2"><span className="truncate text-sm font-semibold">{r.student.name}</span><span className="text-sm font-bold">{formatINR(r.summary.pending)}</span></li>)}</ul>
          </Panel>
        )}
        {role === 'hr_manager' && (
          <Panel title="Leave requests" icon={CalendarCheck} tone="lavender" to={link('/hr')} className="lg:col-span-2">
            {leave.length === 0 ? <EmptyLine>No leave applications yet.</EmptyLine> : (
              <ul className="divide-y divide-[var(--tone-line)]">{[...leave].sort((a, b) => b.appliedOn.localeCompare(a.appliedOn)).slice(0, 5).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5"><div><p className="text-sm font-semibold">{staffName(l.staffId)}</p><p className="text-xs text-muted">{l.type} · {l.days} day{l.days === 1 ? '' : 's'} · {shortDate(l.from)}</p></div><StatusBadge tone={l.status === 'Approved' ? 'success' : l.status === 'Rejected' ? 'danger' : 'warning'}>{l.status}</StatusBadge></li>
              ))}</ul>
            )}
          </Panel>
        )}
        {role === 'librarian' && (
          <Panel title="Overdue books" icon={Clock} tone="aqua" to={link('/library?tab=overdue')} className="lg:col-span-2">
            {(() => { const late = issues.filter((i) => issueStatus(i) === 'Overdue'); return late.length === 0 ? <EmptyLine>No books are overdue.</EmptyLine> : (
              <ul className="divide-y divide-[var(--tone-line)]">{late.slice(0, 5).map((i) => <li key={i.id} className="flex items-center justify-between gap-3 py-2.5"><p className="text-sm font-semibold">{books.find((b) => b.id === i.bookId)?.title ?? 'Book'}</p><span className="text-xs text-muted">due {shortDate(i.dueDate)}</span></li>)}</ul>
            ) })()}
          </Panel>
        )}
        <Panel title="Announcements and notices" icon={role === 'teacher' ? Megaphone : Bell} tone="lavender" to={link('/communication')}>
          <ul className="space-y-2">{news.map((a) => <li key={a.id} className="rounded-xl bg-white/60 px-3 py-2.5"><p className="text-sm font-semibold">{a.title}</p><p className="text-xs text-muted">{a.kind}, {shortDate(a.date)}</p></li>)}{news.length === 0 && <li><EmptyLine>No announcements yet.</EmptyLine></li>}</ul>
        </Panel>
      </section>
      {allowed.has('/examinations') && showTimetable && (
        <section className="grid gap-4 lg:grid-cols-3">
          <Panel title="Upcoming examinations" icon={BookOpen} tone="indigo" to={link('/examinations')} className="lg:col-span-3">
            {upcoming.length === 0 ? <EmptyLine>No examinations are scheduled.</EmptyLine> : (
              <ul className="grid gap-2.5 sm:grid-cols-3">{upcoming.map((e) => <li key={e.id} className="rounded-xl bg-white/60 px-3 py-2.5"><p className="text-sm font-semibold">{e.name}</p><p className="text-xs text-muted">{shortDate(e.startDate)} to {shortDate(e.endDate)}</p></li>)}</ul>
            )}
          </Panel>
        </section>
      )}
    </>
  )
}
