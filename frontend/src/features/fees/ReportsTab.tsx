import { useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Banknote, Hourglass, Percent, Wallet } from 'lucide-react'
import { ExportButton, Toolbar } from '@/components/common/Controls'
import { StatCard } from '@/components/common/StatCard'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { formatINR } from '@/lib/utils'
import { useClassLookup } from '@/hooks/useSchoolData'
import { useFeeBook } from './useFeeBook'

export function ReportsTab() {
  const { rows, payments } = useFeeBook()
  const { classes } = useClassLookup()
  const totals = useMemo(() => { const net = rows.reduce((n, r) => n + r.summary.net, 0); const paid = rows.reduce((n, r) => n + r.summary.paid, 0); return { net, paid, pending: net - paid, late: payments.reduce((n, p) => n + p.lateFee, 0) } }, [rows, payments])
  const monthly = useMemo(() => {
    const m = new Map<string, number>()
    payments.forEach((p) => m.set(p.date.slice(0, 7), (m.get(p.date.slice(0, 7)) ?? 0) + p.amount + p.lateFee))
    return [...m.entries()].sort().map(([k, v]) => ({ month: format(parseISO(`${k}-01`), 'MMM yy'), lakh: Math.round(v / 1000) / 100 }))
  }, [payments])
  const byClass = useMemo(() => classes.map((c) => { const rs = rows.filter((r) => r.student.classId === c.id); const net = rs.reduce((n, r) => n + r.summary.net, 0); const paid = rs.reduce((n, r) => n + r.summary.paid, 0); return { id: c.id, name: c.name, students: rs.length, net, paid, pending: net - paid, pct: net ? Math.round((paid / net) * 100) : 0 } }).filter((r) => r.students > 0), [classes, rows])
  const columns: Column<(typeof byClass)[number]>[] = [
    { key: 'c', header: 'Class', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 's', header: 'Students', render: (r) => r.students },
    { key: 'n', header: 'Payable', sortValue: (r) => r.net, render: (r) => formatINR(r.net) },
    { key: 'p', header: 'Collected', sortValue: (r) => r.paid, render: (r) => formatINR(r.paid) },
    { key: 'pe', header: 'Pending', sortValue: (r) => r.pending, render: (r) => formatINR(r.pending) },
    { key: 'pc', header: 'Collected %', sortValue: (r) => r.pct, render: (r) => `${r.pct}%` },
  ]
  return (
    <div className="space-y-4">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total payable" value={formatINR(totals.net)} icon={Wallet} hint="active students" />
        <StatCard label="Collected" value={formatINR(totals.paid)} icon={Banknote} />
        <StatCard label="Pending" value={formatINR(totals.pending)} icon={Hourglass} />
        <StatCard label="Collection rate" value={`${totals.net ? Math.round((totals.paid / totals.net) * 100) : 0}%`} icon={Percent} hint={`Late fees collected ${formatINR(totals.late)}`} />
      </section>
      <Card tone="accent" className="p-5"><h2 className="font-bold">Collection by month</h2><p className="text-xs text-muted">₹ lakh, by payment date</p>
        <ResponsiveContainer width="100%" height={240}><BarChart data={monthly} margin={{ left: -8, right: 8, top: 12 }}><CartesianGrid vertical={false} stroke="#E5EAF3" strokeDasharray="3 3" /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} /><Tooltip formatter={(v) => `₹${v} lakh`} contentStyle={{ borderRadius: 12, border: '1px solid #E5EAF3', fontSize: 12 }} /><Bar dataKey="lakh" name="Collected" fill="#315EFB" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Card>
      <Card>
        <Toolbar><h2 className="mr-auto font-bold">Class-wise collection</h2><ExportButton onClick={() => downloadCsv('fee-report-by-class.csv', byClass.map((r) => ({ Class: r.name, Students: r.students, Payable: r.net, Collected: r.paid, Pending: r.pending, 'Collected %': r.pct })))} /></Toolbar>
        <DataTable caption="Class-wise fee collection" rows={byClass} columns={columns} pageSize={12} />
      </Card>
    </div>
  )
}
