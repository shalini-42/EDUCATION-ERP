import { Banknote, CalendarCheck, GraduationCap, Hourglass, School, UserRound, Users, Briefcase } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { ChartCard } from '@/components/charts/ChartCard'
import { AttendanceChart, DistributionChart, EnrollmentChart, FeeChart } from '@/components/charts/LazyCharts'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { formatINR, formatNumber } from '@/lib/utils'
import { format, parseISO } from 'date-fns'
import { useAuth } from '@/features/auth/AuthContext'
import { useYears } from '@/hooks/useSchoolData'
import { useDashboardData } from './useDashboardData'

const tone = { New: 'neutral', 'Under Review': 'warning', Approved: 'success', Enrolled: 'success', Rejected: 'danger' } as const
const shortDate = (d: string) => { try { return format(parseISO(d), 'dd MMM') } catch { return d } }

export function AdminDashboard() {
  const { user } = useAuth()
  const { records: years } = useYears()
  const d = useDashboardData()
  const first = user?.name.split(' ')[0] ?? ''
  const current = years.find((y) => y.current)?.label ?? '2026-27'
  return (
    <>
      <PageHeader title={`Welcome back, ${first}`} description="Here is how the school is doing today. Figures update as you work in the app."
        actions={<label className="flex items-center gap-2 text-sm font-medium text-muted">Academic year<select aria-describedby="year-hint" className="h-10 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15" value={current} onChange={() => {}}>{years.map((y) => <option key={y.id} value={y.label} disabled={y.label !== current}>{y.label}</option>)}</select><span id="year-hint" className="sr-only">Demo data covers the current academic year only.</span></label>} />
      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active students" value={formatNumber(d.counts.students)} icon={GraduationCap} hint={`${d.gender.male} boys, ${d.gender.female} girls`} />
        <StatCard label="Teachers" value={formatNumber(d.counts.teachers)} icon={UserRound} />
        <StatCard label="Other staff" value={formatNumber(d.counts.otherStaff)} icon={Briefcase} />
        <StatCard label="Parents" value={formatNumber(d.counts.parents)} icon={Users} />
        <StatCard label="Classes" value={formatNumber(d.counts.classes)} icon={School} hint={`${d.counts.sections} sections`} />
        <StatCard label="Latest attendance" value={d.attendanceToday ? `${d.attendanceToday.percent}%` : 'No data'} icon={CalendarCheck} hint={d.attendanceToday ? shortDate(d.attendanceToday.date) : undefined} />
        <StatCard label="Fees collected" value={formatINR(d.fees.collected)} icon={Banknote} hint={`${d.fees.rate}% of payable`} />
        <StatCard label="Pending fees" value={formatINR(d.fees.pending)} icon={Hourglass} />
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <ChartCard tone="blue" title="Student enrollment" subtitle="Cumulative students by year of admission"><EnrollmentChart data={d.enrollment} /></ChartCard>
        <ChartCard tone="cyan" title="Attendance, recent school days" subtitle="Percentage of students present"><AttendanceChart data={d.attendanceTrend} /></ChartCard>
        <ChartCard tone="orange" title="Monthly fee collection" subtitle="₹ lakh collected, last 6 months"><FeeChart data={d.feeByMonth} /></ChartCard>
        <ChartCard tone="purple" title="Students by class" subtitle="Grade bands"><DistributionChart data={d.distribution} /></ChartCard>
      </section>
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5"><h2 className="text-base font-bold">Recent admissions</h2>
          <ul className="mt-3 divide-y divide-line">{d.recentAdmissions.map((a) => <li key={a.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold">{a.applicantName}</p><p className="text-xs text-muted">{a.classApplied}</p></div><StatusBadge tone={tone[a.status]}>{a.status}</StatusBadge></li>)}{d.recentAdmissions.length === 0 && <li className="py-3 text-sm text-muted">No applications yet.</li>}</ul></Card>
        <Card tone="green" className="p-5"><h2 className="text-base font-bold">Upcoming events</h2>
          <ul className="mt-3 space-y-3">{d.events.map((e) => <li key={e.id} className="flex items-center gap-3"><span className="grid h-11 w-14 shrink-0 place-items-center rounded-xl bg-sky-soft text-xs font-bold text-royal-ink">{shortDate(e.date)}</span><p className="text-sm font-medium">{e.title}</p></li>)}{d.events.length === 0 && <li className="text-sm text-muted">Nothing scheduled.</li>}</ul></Card>
        <Card tone="gray" className="p-5"><h2 className="text-base font-bold">Recent activity</h2>
          <ul className="mt-3 space-y-3">{d.activities.map((a, i) => <li key={i} className="flex gap-3 text-sm text-ink/90"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-royal-bright" /><span>{a.text}<span className="block text-xs text-muted">{shortDate(a.at)}</span></span></li>)}</ul></Card>
      </section>
    </>
  )
}
