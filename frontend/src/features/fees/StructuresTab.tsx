import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { formatINR } from '@/lib/utils'
import { useClassLookup, useFeeCategories, useFeeSettings, useFeeStructures } from '@/hooks/useSchoolData'
import type { FeeCategory } from '@/types/school'

function Categories() {
  const toast = useToast()
  const { records, create, update, remove } = useFeeCategories()
  const [editing, setEditing] = useState<FeeCategory | 'new' | null>(null)
  const [f, setF] = useState({ name: '', frequency: 'Annual', optional: false, amount: '0' })
  const [error, setError] = useState('')
  const [del, setDel] = useState<FeeCategory | null>(null)
  useEffect(() => { if (editing) { const c = editing === 'new' ? null : editing; setF({ name: c?.name ?? '', frequency: c?.frequency ?? 'Annual', optional: c?.optional ?? false, amount: String(c?.defaultAmount ?? 0) }); setError('') } }, [editing])
  const save = () => {
    if (f.name.trim().length < 3) return setError('Enter a category name of at least 3 characters.')
    if (!/^\d+$/.test(f.amount)) return setError('Default amount must be a whole number.')
    if (f.optional && Number(f.amount) < 1) return setError('Optional fees need a default amount above zero.')
    const data = { name: f.name.trim(), frequency: f.frequency as FeeCategory['frequency'], optional: f.optional, defaultAmount: Number(f.amount) }
    if (editing === 'new') create.mutate(data, { onSuccess: () => toast.success('Fee category added') }); else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('Fee category updated') })
    setEditing(null)
  }
  const columns: Column<FeeCategory>[] = [
    { key: 'n', header: 'Category', sortValue: (c) => c.name, render: (c) => <span className="font-semibold">{c.name}</span> },
    { key: 'f', header: 'Frequency', render: (c) => c.frequency },
    { key: 'o', header: 'Applies to', render: (c) => c.optional ? <StatusBadge tone="warning">Optional ({formatINR(c.defaultAmount)})</StatusBadge> : <StatusBadge>All students</StatusBadge> },
    { key: 'a', header: '', className: 'w-24 text-right', render: (c) => <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => setDel(c)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <Card>
      <Toolbar><h2 className="mr-auto font-bold">Fee categories</h2><Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add category</Button></Toolbar>
      <DataTable caption="Fee categories" rows={records} columns={columns} />
      <Modal open={!!editing} onClose={() => setEditing(null)} size="sm" title={editing === 'new' ? 'Add fee category' : 'Edit fee category'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <div className="space-y-4">
          <FormField label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <SelectField label="Frequency" value={f.frequency} onChange={(e) => setF({ ...f, frequency: e.target.value })} options={['Annual', 'Term', 'Monthly', 'One-time'].map((x) => ({ value: x, label: x }))} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-royal" checked={f.optional} onChange={(e) => setF({ ...f, optional: e.target.checked })} />Optional (assigned per student, like transport)</label>
          {f.optional && <FormField label="Default amount (₹)" inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} error={error} />}
          {!f.optional && error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete fee category?" message={`${del?.name} is removed from the list. Amounts already set in class fee structures stay until you edit them.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Category deleted') }); setDel(null) }} />
    </Card>
  )
}

function ClassFees() {
  const toast = useToast()
  const { classes } = useClassLookup()
  const { records: structures, upsert } = useFeeStructures()
  const { records: categories } = useFeeCategories()
  const [classId, setClassId] = useState('')
  const cls = classes.find((c) => c.id === classId) ?? classes.find((c) => c.order === 4) ?? classes[0]
  const structure = structures.find((s) => s.classId === cls?.id)
  const core = categories.filter((c) => !c.optional)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  useEffect(() => { setDraft(Object.fromEntries(core.map((c) => [c.id, String(structure?.items.find((i) => i.categoryId === c.id)?.amount ?? 0)]))); setError('') // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cls?.id, structure, categories])
  if (!cls) return null
  const total = core.reduce((n, c) => n + (Number(draft[c.id]) || 0), 0)
  const save = () => {
    if (core.some((c) => !/^\d+$/.test(draft[c.id] ?? ''))) return setError('Every amount must be a whole number of rupees.')
    upsert.mutate([{ id: `fst_${cls.id}`, classId: cls.id, items: core.map((c) => ({ categoryId: c.id, amount: Number(draft[c.id]) })) }], { onSuccess: () => toast.success(`Fee structure saved for ${cls.name}`) })
  }
  return (
    <Card tone="accent" className="p-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-bold">Class-wise fee structure</h2><p className="text-xs text-muted">Annual amounts, collected in 3 installments.</p></div><div className="w-48"><SelectField label="Class" value={cls.id} onChange={(e) => setClassId(e.target.value)} options={classes.map((c) => ({ value: c.id, label: c.name }))} /></div></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{core.map((c) => <FormField key={c.id} label={`${c.name} (₹)`} inputMode="numeric" value={draft[c.id] ?? ''} onChange={(e) => setDraft({ ...draft, [c.id]: e.target.value })} />)}</div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{error}</p>}
      <div className="mt-4 flex items-center justify-between"><p className="text-sm text-muted">Annual total: <b className="text-lg text-royal-deep">{formatINR(total)}</b></p><Button onClick={save}>Save structure</Button></div>
    </Card>
  )
}

function LateFeeSettings() {
  const toast = useToast()
  const { settings, upsert } = useFeeSettings()
  const [f, setF] = useState({ perDay: '', grace: '', cap: '' })
  const [error, setError] = useState('')
  useEffect(() => setF({ perDay: String(settings.lateFeePerDay), grace: String(settings.graceDays), cap: String(settings.lateFeeCap) }), [settings])
  const save = () => {
    if ([f.perDay, f.grace, f.cap].some((v) => !/^\d+$/.test(v))) return setError('All three values must be whole numbers.')
    upsert.mutate([{ id: settings.id, lateFeePerDay: Number(f.perDay), graceDays: Number(f.grace), lateFeeCap: Number(f.cap) }], { onSuccess: () => toast.success('Late fee rules saved') }); setError('')
  }
  return (
    <Card tone="accent" className="p-5">
      <h2 className="font-bold">Late fee rules</h2><p className="text-xs text-muted">Charged per overdue installment after the grace period, up to the cap.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3"><FormField label="Late fee per day (₹)" inputMode="numeric" value={f.perDay} onChange={(e) => setF({ ...f, perDay: e.target.value })} /><FormField label="Grace days" inputMode="numeric" value={f.grace} onChange={(e) => setF({ ...f, grace: e.target.value })} /><FormField label="Maximum per installment (₹)" inputMode="numeric" value={f.cap} onChange={(e) => setF({ ...f, cap: e.target.value })} /></div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{error}</p>}
      <div className="mt-4 flex justify-end"><Button onClick={save}>Save rules</Button></div>
    </Card>
  )
}

export function StructuresTab() { return <div className="space-y-4"><Categories /><ClassFees /><LateFeeSettings /></div> }
