import { Banknote, CalendarCheck, GraduationCap, Hourglass } from 'lucide-react'
import { StatCard } from '@/components/common/StatCard'
import { ChartCard } from '@/components/charts/ChartCard'
import { AttendanceChart, DistributionChart, EnrollmentChart, FeeChart } from '@/components/charts/LazyCharts'
import { formatINR } from '@/lib/utils'
import { useDashboardData } from '@/features/dashboard/useDashboardData'

export function OverviewTab() {
  const d = useDashboardData()
  return (
    <div className="space-y-4">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active students" value={String(d.counts.students)} icon={GraduationCap} /><StatCard label="Latest attendance" value={d.attendanceToday ? `${d.attendanceToday.percent}%` : 'No data'} icon={CalendarCheck} />
        <StatCard label="Fees collected" value={formatINR(d.fees.collected)} icon={Banknote} hint={`${d.fees.rate}% of payable`} /><StatCard label="Pending fees" value={formatINR(d.fees.pending)} icon={Hourglass} />
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Enrollment growth" subtitle="Cumulative students by year of admission"><EnrollmentChart data={d.enrollment} /></ChartCard>
        <ChartCard title="Attendance trend" subtitle="Recent school days"><AttendanceChart data={d.attendanceTrend} /></ChartCard>
        <ChartCard title="Fee collection" subtitle="₹ lakh per month"><FeeChart data={d.feeByMonth} /></ChartCard>
        <ChartCard title="Class-wise distribution"><DistributionChart data={d.distribution} /></ChartCard>
      </section>
    </div>
  )
}
