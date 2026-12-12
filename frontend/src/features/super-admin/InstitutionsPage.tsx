import { InstitutionsSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, parseISO } from 'date-fns'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { planOf, statusTone } from '@/lib/platform'
import { useInstitutions, usePlans } from '@/hooks/useSchoolData'
import type { Institution } from '@/types/school'

export const fmtDate = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }

const schema = z.object({
  name: z.string().trim().min(3, 'Enter the institution name'),
  city: z.string().trim().min(2, 'Enter the city'),
  state: z.string().trim().min(2, 'Enter the state'),
  board: z.enum(['CBSE', 'ICSE', 'State Board']),
  principal: z.string().trim().min(2, 'Enter the principal’s name'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  students: z.string().regex(/^\d{1,5}$/, 'Enter the number of students'),
  staff: z.string().regex(/^\d{1,4}$/, 'Enter the number of staff'),
  planId: z.string().min(1, 'Choose a plan'),
  status: z.enum(['Active', 'Trial', 'Suspended', 'Expired']),
  subscriptionStart: z.string().min(1, 'Choose a start date'),
  subscriptionEnd: z.string().min(1, 'Choose an end date'),
}).refine((v) => !v.subscriptionStart || !v.subscriptionEnd || v.subscriptionEnd > v.subscriptionStart, { path: ['subscriptionEnd'], message: 'End date must be after the start date' })
type Values = z.infer<typeof schema>

export function InstitutionFormModal({ open, onClose, institution, onSave }: { open: boolean; onClose: () => void; institution?: Institution; onSave: (v: Omit<Institution, 'id' | 'code' | 'createdOn'>) => void }) {
  const { records: plans } = usePlans()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  useEffect(() => { if (open) { const i = institution; reset({ name: i?.name ?? '', city: i?.city ?? '', state: i?.state ?? '', board: i?.board ?? 'CBSE', principal: i?.principal ?? '', email: i?.email ?? '', phone: i?.phone ?? '', students: String(i?.students ?? ''), staff: String(i?.staff ?? ''), planId: i?.planId ?? '', status: i?.status ?? 'Trial', subscriptionStart: i?.subscriptionStart ?? format(new Date(), 'yyyy-MM-dd'), subscriptionEnd: i?.subscriptionEnd ?? '' }) } }, [open, institution, reset])
  const submit = handleSubmit((v) => {
    const plan = plans.find((p) => p.id === v.planId)
    if (plan && Number(v.students) > plan.studentLimit) return void alertLimit(plan.name, plan.studentLimit)
    onSave({ ...v, students: Number(v.students), staff: Number(v.staff) })
  })
  const [limitMsg, setLimitMsg] = useState('')
  function alertLimit(name: string, limit: number) { setLimitMsg(`The ${name} plan allows up to ${limit.toLocaleString('en-IN')} students. Choose a larger plan.`) }
  useEffect(() => { if (open) setLimitMsg('') }, [open])
  return (
    <Modal open={open} onClose={onClose} size="lg" title={institution ? 'Edit institution' : 'Add institution'} description={institution?.code} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{institution ? 'Save changes' : 'Add institution'}</Button></>}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><FormField label="Institution name" error={errors.name?.message} {...register('name')} /></div>
        <FormField label="City" error={errors.city?.message} {...register('city')} /><FormField label="State" error={errors.state?.message} {...register('state')} />
        <SelectField label="Board" options={['CBSE', 'ICSE', 'State Board'].map((b) => ({ value: b, label: b }))} {...register('board')} /><FormField label="Principal" error={errors.principal?.message} {...register('principal')} />
        <FormField label="Email" type="email" error={errors.email?.message} {...register('email')} /><FormField label="Phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
        <FormField label="Students" inputMode="numeric" error={errors.students?.message} {...register('students')} /><FormField label="Staff" inputMode="numeric" error={errors.staff?.message} {...register('staff')} />
        <SelectField label="Plan" placeholder="Choose plan" error={errors.planId?.message} options={plans.filter((p) => p.active || p.id === institution?.planId).map((p) => ({ value: p.id, label: p.name }))} {...register('planId')} />
        <SelectField label="Status" options={['Active', 'Trial', 'Suspended', 'Expired'].map((s) => ({ value: s, label: s }))} {...register('status')} />
        <DatePicker label="Subscription starts" error={errors.subscriptionStart?.message} {...register('subscriptionStart')} /><DatePicker label="Subscription ends" error={errors.subscriptionEnd?.message} {...register('subscriptionEnd')} />
        {limitMsg && <p role="alert" className="text-sm font-medium text-danger-ink sm:col-span-2">{limitMsg}</p>}
      </form>
    </Modal>
  )
}

export function InstitutionsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { records, create, update, remove } = useInstitutions()
  const { records: plans } = usePlans()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [planId, setPlanId] = useState('')
  const [editing, setEditing] = useState<Institution | undefined>()
  const [open, setOpen] = useState(false)
  const [del, setDel] = useState<Institution | null>(null)
  const rows = useMemo(() => records.filter((i) => (!status || i.status === status) && (!planId || i.planId === planId) && (!q || `${i.name} ${i.city} ${i.code}`.toLowerCase().includes(q.toLowerCase()))), [records, q, status, planId])
  const columns: Column<Institution>[] = [
    { key: 'n', header: 'Institution', sortValue: (i) => i.name, render: (i) => <div><p className="font-semibold">{i.name}</p><p className="text-xs text-muted">{i.code} · {i.city}, {i.state}</p></div> },
    { key: 'b', header: 'Board', sortValue: (i) => i.board, render: (i) => i.board },
    { key: 's', header: 'Students', sortValue: (i) => i.students, render: (i) => i.students.toLocaleString('en-IN') },
    { key: 'p', header: 'Plan', sortValue: (i) => planOf(i, plans)?.name ?? '', render: (i) => planOf(i, plans)?.name ?? 'Removed plan' },
    { key: 'st', header: 'Status', sortValue: (i) => i.status, render: (i) => <StatusBadge tone={statusTone[i.status]}>{i.status}</StatusBadge> },
    { key: 'a', header: '', className: 'w-24 text-right', render: (i) => <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><Button size="icon" variant="ghost" aria-label={`Edit ${i.name}`} onClick={() => { setEditing(i); setOpen(true) }}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${i.name}`} onClick={() => setDel(i)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <>
      <PageHeader title="Institutions" description="Every school on the platform, with plan and subscription status." actions={<><ExportButton disabled={!rows.length} onClick={() => downloadCsv('institutions.csv', rows.map((i) => ({ Code: i.code, Name: i.name, City: i.city, State: i.state, Board: i.board, Students: i.students, Plan: planOf(i, plans)?.name ?? '', Status: i.status, 'Subscription ends': i.subscriptionEnd })))} /><Button onClick={() => { setEditing(undefined); setOpen(true) }}><Plus className="size-4" /> Add institution</Button></>} />
      <InstitutionsSummary />
      <Card>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search name, city or code" /><FilterDropdown label="Status" value={status} onChange={setStatus} options={['Active', 'Trial', 'Suspended', 'Expired'].map((s) => ({ value: s, label: s }))} /><FilterDropdown label="Plan" value={planId} onChange={setPlanId} options={plans.map((p) => ({ value: p.id, label: p.name }))} /></Toolbar>
        <DataTable caption="Institutions" rows={rows} columns={columns} onRowClick={(i) => navigate(`/institutions/${i.id}`)} emptyTitle="No institutions match" />
      </Card>
      <InstitutionFormModal open={open} onClose={() => setOpen(false)} institution={editing} onSave={(v) => {
        if (editing) update.mutate({ id: editing.id, patch: v }, { onSuccess: () => toast.success(`${v.name} updated`) })
        else create.mutate({ ...v, code: `EDU-${1001 + records.length}`, createdOn: format(new Date(), 'yyyy-MM-dd') }, { onSuccess: () => toast.success(`${v.name} added`) })
        setOpen(false)
      }} />
      <ConfirmDialog open={!!del} title="Delete institution?" message={`${del?.name} is removed from this browser’s demo data. A real platform would archive it instead.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Institution deleted') }); setDel(null) }} />
    </>
  )
}
