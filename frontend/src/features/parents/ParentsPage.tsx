import { ParentsSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, ExportButton, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { useParents, useStudents } from '@/hooks/useSchoolData'
import type { Parent } from '@/types/school'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the full name'),
  relation: z.enum(['Father', 'Mother', 'Guardian']),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  email: z.string().email('Enter a valid email address'),
  occupation: z.string().trim().min(2, 'Enter an occupation'),
  address: z.string().trim().min(5, 'Enter the address'),
})
type Values = z.infer<typeof schema>
const blank: Values = { name: '', relation: 'Father', phone: '', email: '', occupation: '', address: '' }

export function ParentFormModal({ open, onClose, parent, onSave }: { open: boolean; onClose: () => void; parent?: Parent; onSave: (v: Values) => void }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank })
  useEffect(() => { if (open) reset(parent ? { name: parent.name, relation: parent.relation, phone: parent.phone, email: parent.email, occupation: parent.occupation, address: parent.address } : blank) }, [open, parent, reset])
  const submit = handleSubmit(onSave)
  return (
    <Modal open={open} onClose={onClose} title={parent ? 'Edit parent' : 'Add parent'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{parent ? 'Save changes' : 'Add parent'}</Button></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" error={errors.name?.message} {...register('name')} />
          <SelectField label="Relation" options={['Father', 'Mother', 'Guardian'].map((r) => ({ value: r, label: r }))} {...register('relation')} />
          <FormField label="Phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
          <FormField label="Email" type="email" error={errors.email?.message} {...register('email')} />
          <FormField label="Occupation" error={errors.occupation?.message} {...register('occupation')} />
        </div>
        <TextareaField label="Address" error={errors.address?.message} {...register('address')} />
      </form>
    </Modal>
  )
}

export function ParentsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { records, create, update, remove } = useParents()
  const { records: students, update: updateStudent } = useStudents()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Parent | undefined>()
  const [formOpen, setFormOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Parent | null>(null)
  const childCount = (id: string) => students.filter((s) => s.parentIds.includes(id)).length
  const rows = useMemo(() => records.filter((p) => !q || `${p.name} ${p.phone} ${p.email}`.toLowerCase().includes(q.toLowerCase())), [records, q])

  const columns: Column<Parent>[] = [
    { key: 'name', header: 'Parent', sortValue: (p) => p.name, render: (p) => <div className="flex items-center gap-3"><Avatar name={p.name} /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{p.relation}</p></div></div> },
    { key: 'phone', header: 'Phone', render: (p) => p.phone },
    { key: 'email', header: 'Email', render: (p) => p.email },
    { key: 'children', header: 'Children', sortValue: (p) => childCount(p.id), render: (p) => childCount(p.id) },
    { key: 'actions', header: '', className: 'w-24 text-right', render: (p) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <Button size="icon" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => { setEditing(p); setFormOpen(true) }}><Pencil className="size-4" /></Button>
        <Button size="icon" variant="ghost" aria-label={`Delete ${p.name}`} onClick={() => setToDelete(p)}><Trash2 className="size-4 text-danger-ink" /></Button>
      </div>
    ) },
  ]

  return (
    <>
      <PageHeader title="Parents" description="Parent and guardian contacts, linked to their children."
        actions={<><ExportButton disabled={rows.length === 0} onClick={() => downloadCsv('parents.csv', rows.map((p) => ({ Name: p.name, Relation: p.relation, Phone: p.phone, Email: p.email, Occupation: p.occupation, Children: childCount(p.id) })))} />
          <Button onClick={() => { setEditing(undefined); setFormOpen(true) }}><Plus className="size-4" /> Add parent</Button></>} />
      <ParentsSummary />
      <Card>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search name, phone or email" /></Toolbar>
        <DataTable caption="Parents" rows={rows} columns={columns} onRowClick={(p) => navigate(`/parents/${p.id}`)} emptyTitle="No parents match" />
      </Card>
      <ParentFormModal open={formOpen} onClose={() => setFormOpen(false)} parent={editing} onSave={(v) => {
        if (editing) update.mutate({ id: editing.id, patch: v }, { onSuccess: () => toast.success(`${v.name} updated`) })
        else create.mutate(v, { onSuccess: () => toast.success(`${v.name} added`) })
        setFormOpen(false)
      }} />
      <ConfirmDialog open={!!toDelete} title="Delete parent?" message={toDelete && childCount(toDelete.id) > 0 ? `${toDelete.name} is linked to ${childCount(toDelete.id)} student(s). Those students will lose this contact.` : 'This removes the parent from this browser’s demo data.'}
        onCancel={() => setToDelete(null)} onConfirm={() => {
          const p = toDelete!
          students.filter((s) => s.parentIds.includes(p.id)).forEach((s) => updateStudent.mutate({ id: s.id, patch: { parentIds: s.parentIds.filter((x) => x !== p.id) } }))
          remove.mutate([p.id], { onSuccess: () => toast.success('Parent deleted') }); setToDelete(null)
        }} />
    </>
  )
}
