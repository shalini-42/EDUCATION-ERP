import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Bell, Trash2 } from 'lucide-react'
import { ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { formatINR } from '@/lib/utils'
import { useClassLookup, useFeePayments } from '@/hooks/useSchoolData'
import type { FeePayment } from '@/types/school'
import { statusTone, useFeeBook, type FeeRow } from './useFeeBook'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }

export function PaymentsTab() {
  const navigate = useNavigate()
  const toast = useToast()
  const { payments, students } = useFeeBook()
  const { remove } = useFeePayments()
  const { sectionLabel } = useClassLookup()
  const [q, setQ] = useState('')
  const [mode, setMode] = useState('')
  const [toDelete, setToDelete] = useState<FeePayment | null>(null)
  const name = (id: string) => students.find((s) => s.id === id)?.name ?? 'Former student'
  const rows = useMemo(() => payments.filter((p) => (!mode || p.mode === mode) && (!q || `${p.receiptNo} ${name(p.studentId)}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [payments, q, mode, students])
  const columns: Column<FeePayment>[] = [
    { key: 'r', header: 'Receipt', sortValue: (p) => p.receiptNo, render: (p) => <span className="font-semibold text-royal-ink">{p.receiptNo}</span> },
    { key: 's', header: 'Student', sortValue: (p) => name(p.studentId), render: (p) => { const s = students.find((x) => x.id === p.studentId); return <div><p className="font-semibold">{name(p.studentId)}</p>{s && <p className="text-xs text-muted">{sectionLabel(s.classId, s.sectionId)}</p>}</div> } },
    { key: 'd', header: 'Date', sortValue: (p) => p.date, render: (p) => fmt(p.date) },
    { key: 'm', header: 'Mode', render: (p) => p.mode },
    { key: 'a', header: 'Amount', sortValue: (p) => p.amount + p.lateFee, render: (p) => <span className="font-semibold">{formatINR(p.amount + p.lateFee)}</span> },
    { key: 'x', header: '', className: 'w-16 text-right', render: (p) => <div onClick={(e) => e.stopPropagation()}><Button size="icon" variant="ghost" aria-label={`Delete receipt ${p.receiptNo}`} onClick={() => setToDelete(p)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <Card>
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Search receipt or student" />
        <FilterDropdown label="Mode" value={mode} onChange={setMode} options={['Cash', 'UPI (simulated)', 'Card (simulated)', 'Cheque', 'Bank transfer'].map((m) => ({ value: m, label: m }))} />
        <div className="ml-auto"><ExportButton disabled={!rows.length} onClick={() => downloadCsv('fee-payments.csv', rows.map((p) => ({ Receipt: p.receiptNo, Student: name(p.studentId), Date: p.date, Mode: p.mode, 'Fee amount': p.amount, 'Late fee': p.lateFee, 'Late fee waived': p.lateFeeWaived, Note: p.note })))} /></div>
      </Toolbar>
      <DataTable caption="Payment records" rows={rows} columns={columns} onRowClick={(p) => navigate(`/fees/receipt/${p.id}`)} emptyTitle="No payments found" />
      <ConfirmDialog open={!!toDelete} title="Delete this payment record?" message={`Receipt ${toDelete?.receiptNo} is removed and the student’s pending balance increases by ${formatINR(toDelete?.amount ?? 0)}.`} onCancel={() => setToDelete(null)}
        onConfirm={() => { remove.mutate([toDelete!.id], { onSuccess: () => toast.success('Payment record deleted') }); setToDelete(null) }} />
    </Card>
  )
}

export function PendingTab() {
  const toast = useToast()
  const { rows } = useFeeBook()
  const { classes, sectionLabel } = useClassLookup()
  const [classId, setClassId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const list = useMemo(() => rows.filter((r) => r.summary.pending > 0 && (!classId || r.student.classId === classId)).sort((a, b) => Number(b.summary.status === 'Overdue') - Number(a.summary.status === 'Overdue') || b.summary.pending - a.summary.pending), [rows, classId])
  const totalPending = list.reduce((n, r) => n + r.summary.pending, 0)
  const columns: Column<FeeRow>[] = [
    { key: 'n', header: 'Student', sortValue: (r) => r.student.name, render: (r) => <div><p className="font-semibold">{r.student.name}</p><p className="text-xs text-muted">{sectionLabel(r.student.classId, r.student.sectionId)}</p></div> },
    { key: 'ov', header: 'Overdue installments', render: (r) => r.summary.installments.filter((i) => i.overdue).length || '—' },
    { key: 'p', header: 'Pending', sortValue: (r) => r.summary.pending, render: (r) => <span className="font-semibold">{formatINR(r.summary.pending)}</span> },
    { key: 'l', header: 'Late fee', sortValue: (r) => r.summary.lateOutstanding, render: (r) => r.summary.lateOutstanding ? formatINR(r.summary.lateOutstanding) : '—' },
    { key: 's', header: 'Status', render: (r) => <StatusBadge tone={statusTone[r.summary.status]}>{r.summary.status}</StatusBadge> },
  ]
  return (
    <Card>
      <Toolbar>
        <FilterDropdown label="Class" value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
        <p className="text-sm text-muted">{list.length} students · <b className="text-ink">{formatINR(totalPending)}</b> pending</p>
        <div className="ml-auto flex flex-wrap gap-2">
          {selected.length > 0 && <Button variant="secondary" onClick={() => { toast.success(`Reminder queued for ${selected.length} parent(s). Demo only: nothing is sent.`); setSelected([]) }}><Bell className="size-4" /> Send reminder ({selected.length})</Button>}
          <ExportButton disabled={!list.length} onClick={() => downloadCsv('pending-fees.csv', list.map((r) => ({ Student: r.student.name, Class: sectionLabel(r.student.classId, r.student.sectionId), Pending: r.summary.pending, 'Late fee': r.summary.lateOutstanding, Status: r.summary.status, Phone: r.student.phone })))} />
        </div>
      </Toolbar>
      <DataTable caption="Pending fees" rows={list} columns={columns} selectable selected={selected} onSelectedChange={setSelected} emptyTitle="No pending fees" emptyDescription="Everyone in this selection has paid in full." />
    </Card>
  )
}
