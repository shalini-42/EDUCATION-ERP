import { PayrollSummary } from '@/features/summaries/ModuleSummaries'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { eachDayOfInterval, endOfMonth, format, getDay, parseISO, startOfMonth } from 'date-fns'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Banknote, Pencil, Play, Receipt, Users } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ExportButton, SearchInput, Tabs, Toolbar } from '@/components/common/Controls'
import { StatCard } from '@/components/common/StatCard'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { computePayroll } from '@/lib/payroll'
import { formatINR } from '@/lib/utils'
import { useLeave, usePayroll, useSalary, useStaff } from '@/hooks/useSchoolData'
import type { PayrollEntry, SalaryStructure, StaffMember } from '@/types/school'

const monthLabel = (m: string) => format(parseISO(`${m}-01`), 'MMMM yyyy')

function useUnpaidDays() {
  const { records: leave } = useLeave()
  return (staffId: string, month: string) => {
    const start = startOfMonth(parseISO(`${month}-01`)); const end = endOfMonth(start)
    return leave.filter((l) => l.staffId === staffId && l.type === 'Unpaid' && l.status === 'Approved').reduce((n, l) => {
      const a = parseISO(l.from) < start ? start : parseISO(l.from); const b = parseISO(l.to) > end ? end : parseISO(l.to)
      return a > b ? n : n + eachDayOfInterval({ start: a, end: b }).filter((d) => getDay(d) !== 0).length
    }, 0)
  }
}

function MonthlyTab() {
  const toast = useToast()
  const navigate = useNavigate()
  const { records: staff } = useStaff()
  const { records: salaries } = useSalary()
  const { records: entries, upsert } = usePayroll()
  const unpaid = useUnpaidDays()
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState(false)

  const rows = useMemo(() => staff.filter((s) => s.status !== 'Resigned' && (!q || s.name.toLowerCase().includes(q.toLowerCase()))).flatMap((s) => {
    const sal = salaries.find((x) => x.staffId === s.id)
    if (!sal) return []
    const saved = entries.find((e) => e.id === `${month}_${s.id}`)
    const e: PayrollEntry = saved ?? { ...computePayroll(sal, month, unpaid(s.id, month)), id: `${month}_${s.id}`, status: 'Draft' }
    return [{ ...e, name: s.name, designation: s.designation }]
  }), [staff, salaries, entries, month, q, unpaid])

  const total = rows.reduce((n, r) => n + r.net, 0)
  const pendingRows = rows.filter((r) => r.status === 'Draft')
  const run = () => {
    upsert.mutate(pendingRows.map(({ name: _n, designation: _d, ...e }) => { void _n; void _d; return { ...e, status: 'Processed' as const, processedOn: format(new Date(), 'yyyy-MM-dd') } }), { onSuccess: () => toast.success(`Payroll for ${monthLabel(month)} marked as processed (simulated)`) })
    setConfirm(false)
  }
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'n', header: 'Staff member', sortValue: (r) => r.name, render: (r) => <div><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.designation}</p></div> },
    { key: 'g', header: 'Gross', sortValue: (r) => r.gross, render: (r) => formatINR(r.gross) },
    { key: 'd', header: 'Deductions', sortValue: (r) => r.totalDeductions, render: (r) => <span title={r.unpaidDays ? `Includes ${r.unpaidDays} unpaid leave day(s)` : undefined}>{formatINR(r.totalDeductions)}</span> },
    { key: 'net', header: 'Net pay', sortValue: (r) => r.net, render: (r) => <span className="font-bold">{formatINR(r.net)}</span> },
    { key: 's', header: 'Status', render: (r) => <StatusBadge tone={r.status === 'Processed' ? 'success' : 'warning'}>{r.status}</StatusBadge> },
    { key: 'a', header: '', className: 'text-right', render: (r) => r.status === 'Processed' ? <Button size="sm" variant="secondary" onClick={() => navigate(`/payroll/slip/${r.id}`)}><Receipt className="size-4" /> Slip</Button> : null },
  ]
  return (
    <div className="space-y-4">
      <p role="note" className="rounded-xl bg-warning/15 px-4 py-2.5 text-sm font-medium text-warning-ink">Simulated payroll. Processing only records figures in this browser. No salary is paid and no bank file is created.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Staff in this run" value={String(rows.length)} icon={Users} />
        <StatCard label="Total net pay" value={formatINR(total)} icon={Banknote} />
        <StatCard label="Awaiting processing" value={String(pendingRows.length)} icon={Play} />
      </div>
      <Card>
        <Toolbar>
          <div className="w-44"><FormField label="Month" type="month" value={month} max={format(new Date(), 'yyyy-MM')} onChange={(e) => e.target.value && setMonth(e.target.value)} /></div>
          <div className="self-end"><SearchInput value={q} onChange={setQ} placeholder="Search staff" /></div>
          <div className="ml-auto flex gap-2 self-end"><ExportButton disabled={!rows.length} onClick={() => downloadCsv(`payroll-${month}.csv`, rows.map((r) => ({ Name: r.name, Basic: r.basic, Allowances: r.allowances, Gross: r.gross, PF: r.pf, 'Professional tax': r.professionalTax, TDS: r.tds, 'Unpaid days': r.unpaidDays, 'LOP deduction': r.lopDeduction, Net: r.net, Status: r.status })))} /><Button disabled={pendingRows.length === 0} onClick={() => setConfirm(true)}><Play className="size-4" /> Process payroll</Button></div>
        </Toolbar>
        <DataTable caption={`Payroll for ${monthLabel(month)}`} rows={rows} columns={columns} pageSize={10} emptyTitle="No payroll rows" emptyDescription="Add salary structures for staff first." />
      </Card>
      <ConfirmDialog open={confirm} title={`Process ${monthLabel(month)}?`} message={`${pendingRows.length} salary record(s) will be marked as processed. This is a simulation.`} confirmLabel="Process" onCancel={() => setConfirm(false)} onConfirm={run} />
    </div>
  )
}

function StructureTab() {
  const toast = useToast()
  const { records: staff } = useStaff()
  const { records: salaries, update, create } = useSalary()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [f, setF] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const fields: [keyof SalaryStructure, string][] = [['basic', 'Basic salary (₹)'], ['hraPct', 'HRA (% of basic)'], ['da', 'Dearness allowance (₹)'], ['transport', 'Transport allowance (₹)'], ['otherAllowance', 'Other allowance (₹)'], ['pfPct', 'Provident fund (% of basic)'], ['professionalTax', 'Professional tax (₹)'], ['tds', 'TDS (₹)']]
  const sal = (id: string) => salaries.find((s) => s.staffId === id)
  const rows = staff.filter((s) => s.status !== 'Resigned' && (!q || s.name.toLowerCase().includes(q.toLowerCase())))
  const open = (s: StaffMember) => { const x = sal(s.id); setEditing(s); setError(''); setF(Object.fromEntries(fields.map(([k]) => [k, String(x ? x[k] : k === 'pfPct' ? 12 : k === 'hraPct' ? 20 : 0)]))) }
  const save = () => {
    if (!editing) return
    const bad = fields.find(([k]) => !/^\d+$/.test(f[k] ?? ''))
    if (bad) return setError(`${bad[1]} must be a whole number.`)
    if (Number(f.basic) < 1000) return setError('Basic salary must be at least ₹1,000.')
    if (Number(f.hraPct) > 100 || Number(f.pfPct) > 100) return setError('Percentages cannot exceed 100.')
    const num = Object.fromEntries(fields.map(([k]) => [k, Number(f[k])])) as Partial<SalaryStructure>
    const x = sal(editing.id)
    if (x) update.mutate({ id: x.id, patch: num }, { onSuccess: () => toast.success(`Salary updated for ${editing.name}`) })
    else create.mutate({ id: `ss_${editing.id}`, staffId: editing.id, ...(num as Omit<SalaryStructure, 'id' | 'staffId'>) }, { onSuccess: () => toast.success(`Salary added for ${editing.name}`) })
    setEditing(null)
  }
  const columns: Column<StaffMember>[] = [
    { key: 'n', header: 'Staff member', sortValue: (s) => s.name, render: (s) => <div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted">{s.designation}</p></div> },
    { key: 'b', header: 'Basic', sortValue: (s) => sal(s.id)?.basic ?? 0, render: (s) => sal(s.id) ? formatINR(sal(s.id)!.basic) : <StatusBadge tone="warning">Not set</StatusBadge> },
    { key: 'g', header: 'Gross', render: (s) => sal(s.id) ? formatINR(computePayroll(sal(s.id)!, '2026-01', 0).gross) : '—' },
    { key: 'a', header: '', className: 'w-16 text-right', render: (s) => <Button size="icon" variant="ghost" aria-label={`Edit salary for ${s.name}`} onClick={() => open(s)}><Pencil className="size-4" /></Button> },
  ]
  return (
    <Card>
      <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search staff" /></Toolbar>
      <DataTable caption="Salary structures" rows={rows} columns={columns} pageSize={10} />
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title="Salary structure" description={editing?.name} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">{fields.map(([k, label]) => <FormField key={k} label={label} inputMode="numeric" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}</div>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{error}</p>}
      </Modal>
    </Card>
  )
}

function useMonthly() {
  const { records } = usePayroll()
  return useMemo(() => {
    const m = new Map<string, { month: string; staff: number; gross: number; deductions: number; net: number }>()
    records.filter((r) => r.status === 'Processed').forEach((r) => { const x = m.get(r.month) ?? { month: r.month, staff: 0, gross: 0, deductions: 0, net: 0 }; x.staff += 1; x.gross += r.gross; x.deductions += r.totalDeductions; x.net += r.net; m.set(r.month, x) })
    return [...m.values()].sort((a, b) => b.month.localeCompare(a.month)).map((x) => ({ ...x, id: x.month }))
  }, [records])
}

function HistoryTab() {
  const rows = useMonthly()
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'm', header: 'Month', sortValue: (r) => r.month, render: (r) => <span className="font-semibold">{monthLabel(r.month)}</span> },
    { key: 's', header: 'Staff paid', render: (r) => r.staff },
    { key: 'g', header: 'Gross', render: (r) => formatINR(r.gross) },
    { key: 'd', header: 'Deductions', render: (r) => formatINR(r.deductions) },
    { key: 'n', header: 'Net', sortValue: (r) => r.net, render: (r) => <span className="font-bold">{formatINR(r.net)}</span> },
  ]
  return <Card><Toolbar><h2 className="mr-auto font-bold">Payroll history</h2><ExportButton disabled={!rows.length} onClick={() => downloadCsv('payroll-history.csv', rows.map((r) => ({ Month: r.month, 'Staff paid': r.staff, Gross: r.gross, Deductions: r.deductions, Net: r.net })))} /></Toolbar><DataTable caption="Payroll history" rows={rows} columns={columns} emptyTitle="No processed payroll yet" /></Card>
}

function ReportsTab() {
  const rows = useMonthly()
  const { records } = usePayroll()
  const { records: staff } = useStaff()
  const latest = rows[0]?.month
  const byDept = useMemo(() => {
    const m = new Map<string, { id: string; dept: string; staff: number; net: number }>()
    records.filter((r) => r.month === latest && r.status === 'Processed').forEach((r) => { const d = staff.find((s) => s.id === r.staffId)?.department ?? 'Former staff'; const x = m.get(d) ?? { id: d, dept: d, staff: 0, net: 0 }; x.staff += 1; x.net += r.net; m.set(d, x) })
    return [...m.values()].sort((a, b) => b.net - a.net)
  }, [records, staff, latest])
  if (rows.length === 0) return <Card className="p-8 text-center text-sm text-muted">Process a month of payroll to see reports.</Card>
  const chart = [...rows].reverse().map((r) => ({ month: format(parseISO(`${r.month}-01`), 'MMM yy'), net: Math.round(r.net / 1000) }))
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card tone="accent" className="p-5"><h2 className="font-bold">Net pay by month</h2><p className="text-xs text-muted">₹ thousand</p>
        <ResponsiveContainer width="100%" height={240}><BarChart data={chart} margin={{ left: -8, right: 8, top: 12 }}><CartesianGrid vertical={false} stroke="#E5EAF3" strokeDasharray="3 3" /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} /><Tooltip formatter={(v) => `₹${v}k`} contentStyle={{ borderRadius: 12, border: '1px solid #E5EAF3', fontSize: 12 }} /><Bar dataKey="net" name="Net pay" fill="#315EFB" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Card>
      <Card tone="accent" className="p-5"><h2 className="font-bold">By department, {latest && monthLabel(latest)}</h2>
        <table className="mt-3 w-full text-sm"><caption className="sr-only">Payroll by department</caption><thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-2">Department</th><th scope="col">Staff</th><th scope="col" className="text-right">Net pay</th></tr></thead>
          <tbody className="divide-y divide-line">{byDept.map((d) => <tr key={d.id}><td className="py-2.5 font-semibold">{d.dept}</td><td>{d.staff}</td><td className="text-right">{formatINR(d.net)}</td></tr>)}</tbody></table>
      </Card>
    </div>
  )
}

export function PayrollPage() {
  const [tab, setTab] = useState('monthly')
  return (
    <>
      <PageHeader title="Payroll" description="Salary structures, monthly payroll, salary slips and history. Simulated until a backend is connected." />
      <PayrollSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'monthly', label: 'Monthly payroll' }, { value: 'structure', label: 'Salary structure' }, { value: 'history', label: 'History' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'monthly' && <MonthlyTab />}
      {tab === 'structure' && <StructureTab />}
      {tab === 'history' && <HistoryTab />}
      {tab === 'reports' && <ReportsTab />}
    </>
  )
}
