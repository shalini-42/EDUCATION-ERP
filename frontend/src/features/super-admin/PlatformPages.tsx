import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, Building2, GraduationCap, IndianRupee, Hourglass, TrendingUp } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { ChartCard } from '@/components/charts/ChartCard'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField } from '@/components/ui/Input'
import { daysLeft, mrrOf, statusTone } from '@/lib/platform'
import { formatINR } from '@/lib/utils'
import { useInstitutions, usePlans, usePlatform } from '@/hooks/useSchoolData'
import { fmtDate } from './InstitutionsPage'

const axis = { tickLine: false, axisLine: false, tick: { fill: '#5B6B82', fontSize: 12 } } as const
const tip = { contentStyle: { borderRadius: 12, border: '1px solid #E5EAF3', fontSize: 12 } }
const shades = ['#153477', '#315EFB', '#5B83FF', '#7EA6F2', '#B4CBF7']

function usePlatformStats() {
  const { records: inst } = useInstitutions(); const { records: plans } = usePlans()
  return useMemo(() => {
    const mrr = inst.reduce((n, i) => n + mrrOf(i, plans), 0)
    const byPlan = plans.map((p) => ({ plan: p.name, mrr: inst.filter((i) => i.planId === p.id).reduce((n, i) => n + mrrOf(i, plans), 0), count: inst.filter((i) => i.planId === p.id).length }))
    const byStatus = (['Active', 'Trial', 'Suspended', 'Expired'] as const).map((s) => ({ status: s, count: inst.filter((i) => i.status === s).length }))
    const expiring = inst.filter((i) => i.status !== 'Suspended' && daysLeft(i) >= 0 && daysLeft(i) <= 30).sort((a, b) => a.subscriptionEnd.localeCompare(b.subscriptionEnd))
    return { inst, plans, mrr, byPlan, byStatus, expiring, students: inst.reduce((n, i) => n + i.students, 0) }
  }, [inst, plans])
}

export function PlatformDashboard() {
  const s = usePlatformStats()
  const recent = [...s.inst].sort((a, b) => b.createdOn.localeCompare(a.createdOn)).slice(0, 5)
  return (
    <>
      <PageHeader title="Platform overview" description="Institutions, subscriptions and revenue across EDUCORE ERP. Sample data." />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Institutions" value={String(s.inst.length)} icon={Building2} hint={`${s.byStatus[0].count} active, ${s.byStatus[1].count} on trial`} />
        <StatCard label="Monthly recurring revenue" value={formatINR(s.mrr)} icon={IndianRupee} hint={`ARR ${formatINR(s.mrr * 12)}`} />
        <StatCard label="Students on platform" value={s.students.toLocaleString('en-IN')} icon={GraduationCap} />
        <StatCard label="Expiring in 30 days" value={String(s.expiring.length)} icon={Hourglass} />
      </section>
      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="MRR by plan" subtitle="₹ per month, paying active institutions only">
          <ResponsiveContainer width="100%" height={240}><BarChart data={s.byPlan} margin={{ left: -4, right: 8 }}><CartesianGrid vertical={false} stroke="#E5EAF3" strokeDasharray="3 3" /><XAxis dataKey="plan" {...axis} /><YAxis {...axis} tickFormatter={(v) => `${v / 1000}k`} /><Tooltip {...tip} formatter={(v) => formatINR(Number(v))} /><Bar dataKey="mrr" name="MRR" fill="#315EFB" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <Card tone="accent" className="p-5"><h2 className="font-bold">Renewals due</h2>
          <ul className="mt-3 divide-y divide-line">{s.expiring.map((i) => <li key={i.id} className="flex items-center justify-between py-2.5 text-sm"><Link to={`/institutions/${i.id}`} className="font-semibold text-royal-ink hover:underline">{i.name}</Link><span className="text-xs text-muted">{daysLeft(i)}d</span></li>)}{s.expiring.length === 0 && <li className="py-3 text-sm text-muted">No renewals in the next 30 days.</li>}</ul></Card>
      </section>
      <Card tone="accent" className="p-5"><h2 className="font-bold">Recently onboarded</h2>
        <ul className="mt-3 divide-y divide-line">{recent.map((i) => <li key={i.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><Link to={`/institutions/${i.id}`} className="font-semibold text-royal-ink hover:underline">{i.name}</Link><p className="text-xs text-muted">{i.city}, {i.state} · since {fmtDate(i.createdOn)}</p></div><StatusBadge tone={statusTone[i.status]}>{i.status}</StatusBadge></li>)}</ul></Card>
    </>
  )
}

export function PlatformAnalyticsPage() {
  const s = usePlatformStats()
  const growth = useMemo(() => { const m = new Map<string, number>(); s.inst.forEach((i) => m.set(i.createdOn.slice(0, 7), (m.get(i.createdOn.slice(0, 7)) ?? 0) + 1)); return [...m.entries()].sort().map(([k], i, all) => ({ month: format(parseISO(`${k}-01`), 'MMM yy'), total: all.slice(0, i + 1).reduce((sum, [, n]) => sum + n, 0) })) }, [s.inst])
  const byState = useMemo(() => { const m = new Map<string, number>(); s.inst.forEach((i) => m.set(i.state, (m.get(i.state) ?? 0) + i.students)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([state, students]) => ({ state, students })) }, [s.inst])
  const byBoard = ['CBSE', 'ICSE', 'State Board'].map((b) => ({ board: b, count: s.inst.filter((i) => i.board === b).length }))
  const overLimit = s.inst.filter((i) => { const p = s.plans.find((x) => x.id === i.planId); return p && i.students > p.studentLimit })
  return (
    <>
      <PageHeader title="Platform analytics" description="Growth, revenue mix and geography across all institutions. Sample data." />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="MRR" value={formatINR(s.mrr)} icon={IndianRupee} /><StatCard label="ARR" value={formatINR(s.mrr * 12)} icon={TrendingUp} />
        <StatCard label="Average per paying school" value={formatINR(Math.round(s.mrr / Math.max(1, s.byStatus[0].count)))} icon={Building2} /><StatCard label="Over plan limit" value={String(overLimit.length)} icon={AlertTriangle} hint="upsell candidates" />
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Institutions over time" subtitle="Cumulative, by onboarding month"><ResponsiveContainer width="100%" height={240}><BarChart data={growth} margin={{ left: -20, right: 8 }}><CartesianGrid vertical={false} stroke="#E5EAF3" strokeDasharray="3 3" /><XAxis dataKey="month" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} /><Bar dataKey="total" name="Institutions" fill="#5B83FF" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>
        <ChartCard title="Institutions by status"><div className="flex flex-col items-center gap-4 sm:flex-row"><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={s.byStatus} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">{s.byStatus.map((d, i) => <Cell key={d.status} fill={shades[i]} />)}</Pie><Tooltip {...tip} /></PieChart></ResponsiveContainer><ul className="w-full space-y-2 text-xs sm:w-40">{s.byStatus.map((d, i) => <li key={d.status} className="flex items-center gap-2 text-muted"><span className="size-2.5 rounded-full" style={{ background: shades[i] }} />{d.status}<span className="ml-auto font-semibold text-ink">{d.count}</span></li>)}</ul></div></ChartCard>
        <ChartCard title="Students by state" subtitle="Top 6"><ResponsiveContainer width="100%" height={240}><BarChart data={byState} layout="vertical" margin={{ left: 20, right: 8 }}><CartesianGrid horizontal={false} stroke="#E5EAF3" strokeDasharray="3 3" /><XAxis type="number" {...axis} /><YAxis type="category" dataKey="state" width={110} {...axis} /><Tooltip {...tip} /><Bar dataKey="students" name="Students" fill="#315EFB" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></ChartCard>
        <Card tone="accent" className="p-5"><h2 className="font-bold">Board mix</h2><ul className="mt-3 space-y-3">{byBoard.map((b) => <li key={b.board} className="text-sm"><div className="flex justify-between"><span className="font-semibold">{b.board}</span><span>{b.count}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-sky-soft"><div className="h-full rounded-full bg-royal-bright" style={{ width: `${(b.count / Math.max(1, s.inst.length)) * 100}%` }} /></div></li>)}</ul>
          {overLimit.length > 0 && <><h2 className="mt-5 font-bold">Over their plan limit</h2><ul className="mt-2 space-y-1.5 text-sm">{overLimit.map((i) => <li key={i.id}><Link to={`/institutions/${i.id}`} className="font-semibold text-royal-ink hover:underline">{i.name}</Link> <span className="text-muted">({i.students.toLocaleString('en-IN')} students)</span></li>)}</ul></>}</Card>
      </section>
    </>
  )
}

export function PlatformSettingsPage() {
  const toast = useToast()
  const { settings, update, isLoading } = usePlatform()
  const [f, setF] = useState({ productName: '', supportEmail: '', trial: '', maintenance: false, signup: false, boards: '' })
  const [error, setError] = useState('')
  useEffect(() => { if (settings) setF({ productName: settings.productName, supportEmail: settings.supportEmail, trial: String(settings.defaultTrialDays), maintenance: settings.maintenanceMode, signup: settings.allowSelfSignup, boards: settings.boards.join(', ') }) }, [settings])
  if (isLoading || !settings) return <p role="status" className="p-6 text-sm text-muted">Loading settings…</p>
  const save = () => {
    if (f.productName.trim().length < 3) return setError('Enter the product name.')
    if (!/^\S+@\S+\.\S+$/.test(f.supportEmail)) return setError('Enter a valid support email address.')
    if (!/^\d+$/.test(f.trial) || Number(f.trial) > 90) return setError('Trial days must be a whole number up to 90.')
    const boards = f.boards.split(',').map((b) => b.trim()).filter(Boolean)
    if (!boards.length) return setError('List at least one board.')
    update.mutate({ id: settings.id, patch: { productName: f.productName.trim(), supportEmail: f.supportEmail.trim(), defaultTrialDays: Number(f.trial), maintenanceMode: f.maintenance, allowSelfSignup: f.signup, boards } }, { onSuccess: () => { toast.success('Platform settings saved'); setError('') } })
  }
  return (
    <>
      <PageHeader title="Platform settings" description="SaaS configuration. These switches are saved in this browser and do not change any live system." />
      <Card tone="accent" className="max-w-3xl space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Product name" value={f.productName} onChange={(e) => setF({ ...f, productName: e.target.value })} /><FormField label="Support email" type="email" value={f.supportEmail} onChange={(e) => setF({ ...f, supportEmail: e.target.value })} /><FormField label="Default trial length (days)" inputMode="numeric" value={f.trial} onChange={(e) => setF({ ...f, trial: e.target.value })} /><FormField label="Supported boards (comma separated)" value={f.boards} onChange={(e) => setF({ ...f, boards: e.target.value })} /></div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={f.signup} onChange={(e) => setF({ ...f, signup: e.target.checked })} /><span><b>Allow self sign-up</b><br /><span className="text-muted">When off, new institutions are created by the platform team.</span></span></label>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={f.maintenance} onChange={(e) => setF({ ...f, maintenance: e.target.checked })} /><span><b>Maintenance mode (simulated)</b><br /><span className="text-muted">Would show a maintenance notice to school users. It has no effect in this demo.</span></span></label>
        {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        <div className="flex justify-end"><Button onClick={save}>Save settings</Button></div>
      </Card>
    </>
  )
}
