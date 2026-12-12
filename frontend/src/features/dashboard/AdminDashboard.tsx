import { useState } from 'react'
import { Banknote, Bell, BookOpen, Briefcase, CalendarCheck, CalendarDays, Clock, ClipboardList, GraduationCap, History, Hourglass, IndianRupee, Megaphone, School, UserCheck, UserPlus, UserRound, Users } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { StatCard } from '@/components/common/StatCard'
import { DashboardHero, EmptyLine, Panel, useAllowedLinks, type QuickAction } from '@/components/common/DashboardParts'
import { ChartCard } from '@/components/charts/ChartCard'
import { AttendanceChart, DistributionChart, EnrollmentChart, FeeChart } from '@/components/charts/LazyCharts'
import { StatusBadge } from '@/components/ui/Badge'
import { formatINR, formatNumber } from '@/lib/utils'
import { visibleTo } from '@/lib/communication'
import { PERIODS } from '@/mocks/academic'
import { useAuth } from '@/features/auth/AuthContext'
import { tally } from '@/features/attendance/attendanceUtils'
import { useAnnouncements, useAttendance, useExams, useStaff, useTimetable } from '@/hooks/useSchoolData'
import { useDashboardData } from './useDashboardData'

const tone = { New: 'neutral', 'Under Review': 'warning', Approved: 'success', Enrolled: 'success', Rejected: 'danger' } as const
const shortDate = (d: string) => { try { return format(parseISO(d), 'dd MMM') } catch { return d } }
const DAY_KEYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const quickActions: QuickAction[] = [
  { to: '/admissions', label: 'New admission', icon: UserPlus },
  { to: '/students', label: 'Students', icon: GraduationCap },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/fees', label: 'Collect fees', icon: IndianRupee },
  { to: '/examinations', label: 'Examinations', icon: ClipboardList },
  { to: '/communication', label: 'Announce', icon: Megaphone },
]

export function AdminDashboard() {
  const { user } = useAuth()
  const { allowed, link } = useAllowedLinks()
  const { records: staff } = useStaff()
  const { records: exams } = useExams()
  const { records: announcements } = useAnnouncements()
  const { records: timetable } = useTimetable()
  const { records: sheets } = useAttendance()
  const d = useDashboardData()
  const [now] = useState(() => new Date())
  // Leadership roles differ: the Principal has no Fees or Finance menu, so no fee figures are shown to that role.
  const canFees = allowed.has('/fees')

  const today = format(now, 'yyyy-MM-dd')
  const upcomingExams = exams.filter((e) => e.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 4)
  const news = user ? [...visibleTo(announcements, user.role)].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)).slice(0, 3) : []
  const teachers = staff.filter((s) => s.department === 'Teaching' && s.status !== 'Resigned')
  const designations = [...teachers.reduce((m, t) => m.set(t.designation, (m.get(t.designation) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 4)

  // Today's timetable: how many sections have a class in each period today (counted from the timetable records).
  const dayKey = DAY_KEYS[now.getDay()]
  const todays = timetable.filter((t) => t.day === dayKey)
  const sectionCount = new Set(timetable.map((t) => t.sectionId)).size

  // Teacher attendance: the most recent staff attendance sheet, teachers only.
  const teacherIds = new Set(teachers.map((t) => t.id))
  const staffDates = [...new Set(sheets.filter((s) => s.scope === 'staff').map((s) => s.date))].sort()
  const staffDate = staffDates[staffDates.length - 1]
  const teacherTally = staffDate ? tally(sheets.filter((s) => s.scope === 'staff' && s.date === staffDate).flatMap((s) => Object.entries(s.entries).filter(([id]) => teacherIds.has(id)).map(([, v]) => v))) : null

  const [previous, latest] = d.attendanceTrend.slice(-2)
  const change = previous && latest ? Math.round((latest.present - previous.present) * 10) / 10 : 0
  const attendanceChange = change !== 0 ? { value: `${Math.abs(change)} pts`, up: change > 0 } : undefined
  const activities = canFees ? d.activities : d.activities.filter((a) => !/^Fee receipt/.test(a.text))

  return (
    <>
      <DashboardHero subtitle="Here is how the school is doing today. Figures update as you work in the app." actions={quickActions} />

      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="blue" label="Total students" value={formatNumber(d.counts.students)} icon={GraduationCap} hint={`${d.gender.male} boys, ${d.gender.female} girls`} />
        <StatCard tone="purple" label="Total teachers" value={formatNumber(d.counts.teachers)} icon={UserRound} hint={`${teachers.filter((t) => t.status === 'On Leave').length} on leave`} />
        <StatCard tone="green" label="Total classes" value={formatNumber(d.counts.classes)} icon={School} hint={`${d.counts.sections} sections`} />
        <StatCard tone="cyan" label="Latest attendance" value={d.attendanceToday ? `${d.attendanceToday.percent}%` : 'No data'} icon={CalendarCheck} trend={attendanceChange} hint={d.attendanceToday ? shortDate(d.attendanceToday.date) : undefined} />
        {canFees && <StatCard tone="orange" label="Fees collected" value={formatINR(d.fees.collected)} icon={Banknote} hint={`${d.fees.rate}% of payable`} />}
        {canFees && <StatCard tone="pink" label="Pending fees" value={formatINR(d.fees.pending)} icon={Hourglass} />}
        <StatCard tone="indigo" label="Parents" value={formatNumber(d.counts.parents)} icon={Users} />
        <StatCard tone="teal" label="Other staff" value={formatNumber(d.counts.otherStaff)} icon={Briefcase} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard tone="primary" className="lg:col-span-2" title="Student enrollment" subtitle="Cumulative students by year of admission"><EnrollmentChart data={d.enrollment} /></ChartCard>
        <Panel title="Teachers" icon={UserRound} tone="lavender" to={link('/staff')}>
          <dl className="grid grid-cols-2 gap-3">
            {[['Active', teachers.filter((t) => t.status === 'Active').length], ['On leave', teachers.filter((t) => t.status === 'On Leave').length]].map(([label, n]) => (
              <div key={label} className="rounded-xl bg-white/60 p-3"><dt className="text-xs text-muted">{label}</dt><dd className="text-2xl font-extrabold">{n}</dd></div>
            ))}
          </dl>
          <ul className="mt-4 space-y-3">
            {designations.map(([name, n]) => (
              <li key={name}>
                <div className="flex justify-between gap-2 text-sm"><span>{name}</span><span className="font-bold">{n}</span></div>
                <div aria-hidden className="mt-1 h-2 rounded-full bg-white/70"><div className="h-full rounded-full bg-[var(--tone-icon)]" style={{ width: `${(n / Math.max(1, teachers.length)) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <ChartCard tone="mint" title="Attendance analytics" subtitle="Percentage of students present, recent school days"><AttendanceChart data={d.attendanceTrend} /></ChartCard>
        {canFees
          ? <ChartCard tone="peach" title="Fee collection overview" subtitle="₹ lakh collected, last 6 months"><FeeChart data={d.feeByMonth} /></ChartCard>
          : <ChartCard tone="aqua" title="Students by class" subtitle="Grade bands"><DistributionChart data={d.distribution} /></ChartCard>}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Panel title="Today’s timetable" icon={Clock} tone="primary" to={link('/timetable')}>
          {todays.length === 0 ? <EmptyLine>No classes are timetabled for {format(now, 'EEEE')}.</EmptyLine> : (
            <ul className="space-y-2.5">
              {PERIODS.map((p) => {
                const n = todays.filter((t) => t.period === p.n).length
                return (
                  <li key={p.n}>
                    <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">Period {p.n} <span className="font-normal text-muted">{p.time}</span></span><span className="text-xs text-muted">{n} of {sectionCount} sections</span></div>
                    <div aria-hidden className="mt-1 h-1.5 rounded-full bg-white/70"><div className="h-full rounded-full bg-[var(--tone-icon)]" style={{ width: `${sectionCount ? (n / sectionCount) * 100 : 0}%` }} /></div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
        <Panel title="Teacher attendance" icon={UserCheck} tone="lavender" to={link('/attendance')}>
          {!teacherTally || teacherTally.total === 0 ? <EmptyLine>No staff attendance has been marked yet.</EmptyLine> : (
            <>
              <p className="text-3xl font-extrabold">{teacherTally.percent}%<span className="ml-2 text-sm font-medium text-muted">present on {shortDate(staffDate!)}</span></p>
              <dl className="mt-4 grid grid-cols-2 gap-2.5">
                {(['Present', 'Absent', 'Late', 'Leave'] as const).map((k) => <div key={k} className="rounded-xl bg-white/60 px-3 py-2"><dt className="text-xs text-muted">{k}</dt><dd className="text-lg font-extrabold">{teacherTally[k]}</dd></div>)}
              </dl>
            </>
          )}
        </Panel>
        <Panel title="Upcoming examinations" icon={BookOpen} tone="indigo" to={link('/examinations')}>
          <ul className="space-y-2">{upcomingExams.map((e) => <li key={e.id} className="rounded-xl bg-white/60 px-3 py-2.5"><p className="text-sm font-semibold">{e.name}</p><p className="text-xs text-muted">{shortDate(e.startDate)} to {shortDate(e.endDate)}</p></li>)}{upcomingExams.length === 0 && <li><EmptyLine>No examinations are scheduled.</EmptyLine></li>}</ul>
        </Panel>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Panel title="Recent admissions" icon={UserPlus} tone="pink" to={link('/admissions')}>
          <ul className="divide-y divide-[var(--tone-line)]">{d.recentAdmissions.map((a) => <li key={a.id} className="flex items-center justify-between gap-3 py-2.5"><div><p className="text-sm font-semibold">{a.applicantName}</p><p className="text-xs text-muted">{a.classApplied}</p></div><StatusBadge tone={tone[a.status]}>{a.status}</StatusBadge></li>)}{d.recentAdmissions.length === 0 && <li><EmptyLine>No applications yet.</EmptyLine></li>}</ul>
        </Panel>
        {canFees ? <ChartCard tone="aqua" title="Students by class" subtitle="Grade bands"><DistributionChart data={d.distribution} /></ChartCard>
          : <Panel title="Upcoming events" icon={CalendarDays} tone="mint"><ul className="space-y-3">{d.events.map((e) => <li key={e.id} className="flex items-center gap-3"><span className="grid h-11 w-14 shrink-0 place-items-center rounded-xl bg-white/70 text-xs font-bold text-royal-ink">{shortDate(e.date)}</span><p className="text-sm font-medium">{e.title}</p></li>)}{d.events.length === 0 && <li><EmptyLine>No upcoming events.</EmptyLine></li>}</ul></Panel>}
        <Panel title="Announcements and notices" icon={Bell} tone="primary" to={link('/communication')}>
          <ul className="space-y-2">{news.map((a) => <li key={a.id} className="rounded-xl bg-white/60 px-3 py-2.5"><p className="text-sm font-semibold">{a.title}</p><p className="text-xs text-muted">{a.kind}, {shortDate(a.date)}</p></li>)}{news.length === 0 && <li><EmptyLine>No announcements yet.</EmptyLine></li>}</ul>
        </Panel>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {canFees && <Panel title="Upcoming events" icon={CalendarDays} tone="mint"><ul className="space-y-3">{d.events.map((e) => <li key={e.id} className="flex items-center gap-3"><span className="grid h-11 w-14 shrink-0 place-items-center rounded-xl bg-white/70 text-xs font-bold text-royal-ink">{shortDate(e.date)}</span><p className="text-sm font-medium">{e.title}</p></li>)}{d.events.length === 0 && <li><EmptyLine>No upcoming events.</EmptyLine></li>}</ul></Panel>}
        <Panel title="Recent school activities" icon={History} tone="aqua" className={canFees ? '' : 'lg:col-span-2'}>
          <ul className="space-y-3">{activities.map((a, i) => <li key={i} className="flex gap-3 text-sm"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--tone-icon)]" /><span>{a.text}<span className="block text-xs text-muted">{shortDate(a.at)}</span></span></li>)}{activities.length === 0 && <li><EmptyLine>Nothing has happened yet.</EmptyLine></li>}</ul>
        </Panel>
      </section>
    </>
  )
}
