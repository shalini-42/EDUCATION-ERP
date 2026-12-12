/** Summary cards for module pages. Every figure is counted from the same records the page lists. */
import { format } from 'date-fns'
import { Award, Bell, Book, BookOpen, Building2, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, Hourglass, Layers, Library, Mail, Megaphone, Pin, School, ShieldCheck, UserCheck, UserRound, Users, type LucideIcon } from 'lucide-react'
import { StatCard } from '@/components/common/StatCard'
import { useAnnouncements, useAttendance, useBooks, useDrivers, usePayroll, useRoutes, useSalary, useTimetable, useTransportAllocs, useVehicles, useCertificates, useClasses, useExams, useHomework, useInstitutions, useIssues, useMessages, useParents, usePlans, useSchoolSettings, useStaff, useStudents, useSubjects, useUsers } from '@/hooks/useSchoolData'
import { tally } from '@/features/attendance/attendanceUtils'
import { useFeeBook } from '@/features/fees/useFeeBook'
import { formatINR } from '@/lib/utils'
import { visibleTo } from '@/lib/communication'
import { issueStatus } from '@/lib/library'
import { useAuth } from '@/features/auth/AuthContext'
import type { Tone } from '@/lib/tones'

/** School-wide totals are only for leadership; other roles keep their narrower views. */
const useLeadership = () => { const { user } = useAuth(); return user?.role === 'institution_admin' || user?.role === 'principal' }

type Item = [label: string, value: number | string, icon: LucideIcon, tone: Tone]

function Strip({ items }: { items: Item[] }) {
  return (
    <section aria-label="Summary" className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4 print:hidden">
      {items.map(([label, value, icon, tone]) => <StatCard key={label} label={label} value={String(value)} icon={icon} tone={tone} />)}
    </section>
  )
}
const today = () => format(new Date(), 'yyyy-MM-dd')

export function StudentsSummary() {
  const { records } = useStudents()
  const active = records.filter((s) => s.status === 'Active')
  return <Strip items={[['Total on roll', records.length, Users, 'blue'], ['Currently active', active.length, UserCheck, 'green'], ['Boys, active', active.filter((s) => s.gender === 'Male').length, GraduationCap, 'cyan'], ['Girls, active', active.filter((s) => s.gender === 'Female').length, GraduationCap, 'pink']]} />
}
export function StaffSummary() {
  const { records } = useStaff()
  const current = records.filter((s) => s.status !== 'Resigned')
  return <Strip items={[['All employees', current.length, Users, 'purple'], ['Teaching', current.filter((s) => s.department === 'Teaching').length, UserRound, 'indigo'], ['Support teams', current.filter((s) => s.department !== 'Teaching').length, School, 'teal'], ['Away on leave', current.filter((s) => s.status === 'On Leave').length, CalendarDays, 'orange']]} />
}
export function ParentsSummary() {
  const { records } = useParents()
  const count = (r: string) => records.filter((p) => p.relation === r).length
  return <Strip items={[['All contacts', records.length, Users, 'purple'], ['Fathers', count('Father'), UserRound, 'blue'], ['Mothers', count('Mother'), UserRound, 'pink'], ['Guardians', count('Guardian'), ShieldCheck, 'teal']]} />
}
export function AcademicsSummary() {
  const { records: subjects } = useSubjects()
  const { records: classes } = useClasses()
  return <Strip items={[['Subjects offered', subjects.length, BookOpen, 'indigo'], ['Core', subjects.filter((s) => s.category === 'Core').length, Layers, 'blue'], ['Languages', subjects.filter((s) => s.category === 'Language').length, Book, 'purple'], ['Classes', classes.length, School, 'green']]} />
}
export function ExamsSummary() {
  const leadership = useLeadership()
  const { records } = useExams()
  if (!leadership) return null
  const t = today()
  return <Strip items={[['Exams planned', records.length, ClipboardList, 'indigo'], ['Yet to start', records.filter((e) => e.startDate > t).length, Hourglass, 'orange'], ['In progress', records.filter((e) => e.startDate <= t && e.endDate >= t).length, CalendarDays, 'cyan'], ['Finished', records.filter((e) => e.endDate < t).length, CheckCircle2, 'green']]} />
}
export function CertificatesSummary() {
  const { records } = useCertificates()
  const count = (t: string) => records.filter((c) => c.type === t).length
  return <Strip items={[['Certificates issued', records.length, Award, 'yellow'], ['Bonafide', count('Bonafide'), ShieldCheck, 'blue'], ['Transfer', count('Transfer'), School, 'pink'], ['Character', count('Character'), UserCheck, 'green']]} />
}
export function LibrarySummary() {
  const { records: books } = useBooks()
  const { records: issues } = useIssues()
  return <Strip items={[['Book titles', books.length, Library, 'teal'], ['Total copies', books.reduce((n, b) => n + b.copies, 0), Book, 'blue'], ['On loan', issues.filter((i) => !i.returnedOn).length, BookOpen, 'purple'], ['Past due date', issues.filter((i) => issueStatus(i) === 'Overdue').length, Hourglass, 'pink']]} />
}
export function CommunicationSummary() {
  const { user } = useAuth()
  const { records } = useAnnouncements()
  const { records: messages } = useMessages()
  const visible = user ? visibleTo(records, user.role) : []
  const staffSide = user?.role === 'institution_admin' || user?.role === 'principal'
  const items: Item[] = [['Posts for you', visible.length, Megaphone, 'pink'], ['Pinned posts', visible.filter((a) => a.pinned).length, Pin, 'orange'], ['Event posts', visible.filter((a) => a.kind === 'Event').length, CalendarDays, 'purple']]
  items.push(staffSide ? ['Messages sent', messages.length, Mail, 'blue'] : ['Circulars', visible.filter((a) => a.kind === 'Circular').length, Bell, 'blue'])
  return <Strip items={items} />
}
export function SettingsSummary() {
  const { settings } = useSchoolSettings()
  const { records: users } = useUsers()
  return <Strip items={[['Board', settings.board, School, 'blue'], ['User accounts', users.length, Users, 'purple'], ['Active accounts', users.filter((u) => u.status === 'Active').length, UserCheck, 'green'], ['Working days a week', settings.workingDays.length, CalendarDays, 'orange']]} />
}
export function HomeworkSummary() {
  const leadership = useLeadership()
  const { records } = useHomework()
  if (!leadership) return null
  const t = today()
  return <Strip items={[['Assignments set', records.length, BookOpen, 'green'], ['Still open', records.filter((h) => h.dueDate >= t).length, Hourglass, 'orange'], ['Past due date', records.filter((h) => h.dueDate < t).length, CheckCircle2, 'blue'], ['Sections covered', new Set(records.map((h) => h.sectionId)).size, School, 'purple']]} />
}
export function PlansSummary() {
  const { records } = usePlans()
  const { records: institutions } = useInstitutions()
  return <Strip items={[['Plans', records.length, Layers, 'purple'], ['On sale', records.filter((p) => p.active).length, CheckCircle2, 'green'], ['Institutions subscribed', institutions.length, Building2, 'blue'], ['On trial', institutions.filter((i) => i.status === 'Trial').length, Hourglass, 'orange']]} />
}
export function InstitutionsSummary() {
  const { records } = useInstitutions()
  const count = (s: string) => records.filter((i) => i.status === s).length
  return <Strip items={[['Institutions', records.length, Building2, 'blue'], ['Active', count('Active'), CheckCircle2, 'green'], ['Trial', count('Trial'), Hourglass, 'orange'], ['Suspended or expired', count('Suspended') + count('Expired'), ShieldCheck, 'pink']]} />
}
export function FeesSummary() {
  const { rows } = useFeeBook()
  const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + pick(r), 0)
  return <Strip items={[['Net payable', formatINR(sum((r) => r.summary.net)), Layers, 'blue'], ['Collected so far', formatINR(sum((r) => r.summary.paid)), CheckCircle2, 'orange'], ['Pending balance', formatINR(sum((r) => r.summary.pending)), Hourglass, 'pink'], ['Overdue accounts', rows.filter((r) => r.summary.status === 'Overdue').length, Bell, 'yellow']]} />
}
export function AttendanceSummary() {
  const leadership = useLeadership()
  const { records } = useAttendance()
  if (!leadership) return null
  const sheets = records.filter((r) => r.scope === 'student')
  const latest = sheets.map((r) => r.date).sort().pop()
  const t = tally(sheets.filter((r) => r.date === latest).flatMap((r) => Object.values(r.entries)))
  return <Strip items={[['Present that day', t.Present, UserCheck, 'green'], ['Absent that day', t.Absent, Users, 'pink'], ['Late that day', t.Late, Hourglass, 'orange'], ['Attendance rate', t.total ? `${t.percent}%` : 'No data', CalendarDays, 'cyan']]} />
}
export function PayrollSummary() {
  const { records } = usePayroll()
  const { records: salaries } = useSalary()
  const month = records.map((r) => r.month).sort().pop()
  const run = records.filter((r) => r.month === month)
  return <Strip items={[['Salary structures', salaries.length, Layers, 'purple'], ['Slips in latest run', run.length, ClipboardList, 'blue'], ['Latest gross', formatINR(run.reduce((n, r) => n + r.gross, 0)), Award, 'orange'], ['Latest deductions', formatINR(run.reduce((n, r) => n + r.totalDeductions, 0)), Hourglass, 'pink']]} />
}
export function TransportSummary() {
  const { records: vehicles } = useVehicles()
  const { records: routes } = useRoutes()
  const { records: drivers } = useDrivers()
  const { records: riders } = useTransportAllocs()
  return <Strip items={[['Fleet size', vehicles.length, School, 'cyan'], ['Routes run', routes.length, Layers, 'blue'], ['Drivers listed', drivers.length, UserRound, 'purple'], ['Students riding', riders.length, Users, 'green']]} />
}
export function TimetableSummary() {
  const leadership = useLeadership()
  const { records } = useTimetable()
  if (!leadership) return null
  const unique = (pick: (r: (typeof records)[number]) => string) => new Set(records.map(pick)).size
  return <Strip items={[['Periods scheduled', records.length, CalendarDays, 'cyan'], ['Sections timetabled', unique((r) => r.sectionId), School, 'green'], ['Teachers assigned', unique((r) => r.teacherId), UserRound, 'purple'], ['Rooms in use', unique((r) => r.room), Building2, 'blue']]} />
}
