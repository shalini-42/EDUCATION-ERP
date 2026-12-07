import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { IndianRupee, SlidersHorizontal } from 'lucide-react'
import { ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { formatINR } from '@/lib/utils'
import { useClassLookup, useFeePayments } from '@/hooks/useSchoolData'
import type { PayMode } from '@/types/school'
import { statusTone, useFeeBook, type FeeRow } from './useFeeBook'
import { AdjustModal } from './AdjustModal'

const modes: PayMode[] = ['Cash', 'UPI (simulated)', 'Card (simulated)', 'Cheque', 'Bank transfer']

export function CollectionTab({ initialStatus = '' }: { initialStatus?: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { rows, payments } = useFeeBook()
  const { classes, sectionLabel } = useClassLookup()
  const { create } = useFeePayments()
  const [q, setQ] = useState('')
  const [classId, setClassId] = useState('')
  const [status, setStatus] = useState(initialStatus)
  const [collect, setCollect] = useState<FeeRow | null>(null)
  const [adjust, setAdjust] = useState<FeeRow | null>(null)
  const [f, setF] = useState({ amount: '', mode: 'Cash' as PayMode, note: '', waive: false })
  const [error, setError] = useState('')

  const list = useMemo(() => rows.filter((r) => (!classId || r.student.classId === classId) && (!status || r.summary.status === status) && (!q || `${r.student.name} ${r.student.admissionNo}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, classId, status])
  useEffect(() => { if (collect) { setF({ amount: String(collect.summary.pending), mode: 'Cash', note: '', waive: false }); setError('') } }, [collect])

  const late = collect?.summary.lateOutstanding ?? 0
  const save = () => {
    if (!collect) return
    const amount = Number(f.amount)
    if (!/^\d+$/.test(f.amount) || amount < 1) return setError('Enter the amount as a whole number of rupees.')
    if (amount > collect.summary.pending + 0) return setError(`The amount cannot exceed the pending ${formatINR(collect.summary.pending)}.`)
    const no = `FR-${20000 + payments.length + 1}`
    create.mutate({ receiptNo: no, studentId: collect.student.id, amount, lateFee: f.waive ? 0 : late, lateFeeWaived: f.waive ? late : 0, date: format(new Date(), 'yyyy-MM-dd'), mode: f.mode, note: f.note.trim() }, {
      onSuccess: (p) => { toast.success(`Simulated payment recorded. Receipt ${no}`); navigate(`/fees/receipt/${p.id}`) },
    })
    setCollect(null)
  }

  const columns: Column<FeeRow>[] = [
    { key: 'n', header: 'Student', sortValue: (r) => r.student.name, render: (r) => <div><p className="font-semibold">{r.student.name}</p><p className="text-xs text-muted">{sectionLabel(r.student.classId, r.student.sectionId)} · {r.student.admissionNo}</p></div> },
    { key: 'net', header: 'Payable', sortValue: (r) => r.summary.net, render: (r) => formatINR(r.summary.net) },
    { key: 'paid', header: 'Paid', sortValue: (r) => r.summary.paid, render: (r) => formatINR(r.summary.paid) },
    { key: 'p', header: 'Pending', sortValue: (r) => r.summary.pending, render: (r) => <span className="font-semibold">{formatINR(r.summary.pending)}</span> },
    { key: 's', header: 'Status', sortValue: (r) => r.summary.status, render: (r) => <StatusBadge tone={statusTone[r.summary.status]}>{r.summary.status}</StatusBadge> },
    { key: 'a', header: '', className: 'text-right', render: (r) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <Button size="icon" variant="ghost" aria-label={`Discounts and concessions for ${r.student.name}`} onClick={() => setAdjust(r)}><SlidersHorizontal className="size-4" /></Button>
        <Button size="sm" disabled={r.summary.pending === 0} onClick={() => setCollect(r)}><IndianRupee className="size-4" /> Collect</Button>
      </div>
    ) },
  ]
  return (
    <Card>
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Search student or admission no." />
        <FilterDropdown label="Class" value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
        <FilterDropdown label="Status" value={status} onChange={setStatus} options={['Paid', 'Partial', 'Overdue', 'Unpaid'].map((s) => ({ value: s, label: s }))} />
        <div className="ml-auto"><ExportButton disabled={!list.length} onClick={() => downloadCsv('fee-status.csv', list.map((r) => ({ Student: r.student.name, Class: sectionLabel(r.student.classId, r.student.sectionId), Payable: r.summary.net, Paid: r.summary.paid, Pending: r.summary.pending, 'Late fee due': r.summary.lateOutstanding, Status: r.summary.status })))} /></div>
      </Toolbar>
      <DataTable caption="Student fee status" rows={list} columns={columns} emptyTitle="No students match" />
      <Modal open={!!collect} onClose={() => setCollect(null)} size="md" title="Collect fee" description={collect ? `${collect.student.name} · ${sectionLabel(collect.student.classId, collect.student.sectionId)}` : undefined} footer={<><Button variant="secondary" onClick={() => setCollect(null)}>Cancel</Button><Button onClick={save}>Record payment</Button></>}>
        {collect && (
          <div className="space-y-4">
            <p role="note" className="rounded-xl bg-warning/15 px-4 py-2.5 text-sm font-medium text-warning-ink">Simulated payment. This records a receipt in this browser only. No money is processed or verified.</p>
            <table className="w-full text-sm"><caption className="sr-only">Installments</caption><thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-1.5">Installment</th><th scope="col">Due</th><th scope="col">Amount</th><th scope="col">Paid</th></tr></thead>
              <tbody className="divide-y divide-line">{collect.summary.installments.map((i) => <tr key={i.n}><td className="py-2 font-semibold">{i.n}</td><td className={i.overdue ? 'text-danger-ink' : ''}>{format(parseISO(i.due), 'dd MMM yyyy')}{i.overdue ? ' (overdue)' : ''}</td><td>{formatINR(i.amount)}</td><td>{formatINR(i.paid)}</td></tr>)}</tbody></table>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={`Amount (pending ${formatINR(collect.summary.pending)})`} inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} error={error} />
              <SelectField label="Payment mode" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as PayMode })} options={modes.map((m) => ({ value: m, label: m }))} />
            </div>
            {late > 0 && (
              <label className="flex items-start gap-2 rounded-xl bg-danger/5 px-4 py-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={f.waive} onChange={(e) => setF({ ...f, waive: e.target.checked })} /><span>Late fee of <b>{formatINR(late)}</b> applies. Tick to waive it.</span></label>
            )}
            <TextareaField label="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </div>
        )}
      </Modal>
      <AdjustModal row={adjust} onClose={() => setAdjust(null)} />
    </Card>
  )
}
