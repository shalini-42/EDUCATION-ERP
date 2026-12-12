import { StaffSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Briefcase, Mail, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { FileUploader, ImageUploader } from '@/components/forms/Uploaders'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { useClassLookup, useStaff, useSubjects, useTimetable } from '@/hooks/useSchoolData'
import { DirectoryCard, ViewToggle, type DirectoryView } from '@/components/common/DirectoryCard'
import { EmptyState } from '@/components/common/EmptyState'
import type { Doc, StaffMember } from '@/types/school'

export const departments = ['Teaching', 'Administration', 'Accounts', 'HR', 'Library', 'Transport', 'Support', 'Health', 'IT']
export const staffTone = { Active: 'success', 'On Leave': 'warning', Resigned: 'danger' } as const

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the full name'),
  gender: z.enum(['Male', 'Female', 'Other']),
  department: z.string().min(1, 'Choose a department'),
  designation: z.string().trim().min(2, 'Enter the designation'),
  joiningDate: z.string().min(1, 'Choose the joining date'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  email: z.string().email('Enter a valid email address'),
  address: z.string().trim().min(5, 'Enter the address'),
  status: z.enum(['Active', 'On Leave', 'Resigned']),
})
type Values = z.infer<typeof schema>
const blank: Values = { name: '', gender: 'Male', department: '', designation: '', joiningDate: '', phone: '', email: '', address: '', status: 'Active' }

export function StaffFormModal({ open, onClose, staff, onSave }: { open: boolean; onClose: () => void; staff?: StaffMember; onSave: (v: Values & { photo?: string; documents: Doc[] }) => void }) {
  const [photo, setPhoto] = useState<string>()
  const [docs, setDocs] = useState<Doc[]>([])
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank })
  useEffect(() => {
    if (!open) return
    if (staff) { const { id: _id, empNo: _e, photo: p, documents, ...rest } = staff; void _id; void _e; reset(rest); setPhoto(p); setDocs(documents) } else { reset(blank); setPhoto(undefined); setDocs([]) }
  }, [open, staff, reset])
  const submit = handleSubmit((v) => onSave({ ...v, photo, documents: docs }))
  return (
    <Modal open={open} onClose={onClose} size="lg" title={staff ? 'Edit staff member' : 'Add staff member'} description={staff?.empNo} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{staff ? 'Save changes' : 'Add staff member'}</Button></>}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-5">
        <ImageUploader value={photo} onChange={setPhoto} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" error={errors.name?.message} {...register('name')} />
          <SelectField label="Gender" options={['Male', 'Female', 'Other'].map((g) => ({ value: g, label: g }))} {...register('gender')} />
          <SelectField label="Department" placeholder="Choose department" error={errors.department?.message} options={departments.map((d) => ({ value: d, label: d }))} {...register('department')} />
          <FormField label="Designation" error={errors.designation?.message} {...register('designation')} />
          <DatePicker label="Joining date" error={errors.joiningDate?.message} {...register('joiningDate')} />
          <SelectField label="Employment status" options={['Active', 'On Leave', 'Resigned'].map((g) => ({ value: g, label: g }))} {...register('status')} />
          <FormField label="Phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
          <FormField label="Email" type="email" error={errors.email?.message} {...register('email')} />
        </div>
        <TextareaField label="Address" error={errors.address?.message} {...register('address')} />
        <FileUploader value={docs} onChange={setDocs} label="Staff documents" />
      </form>
    </Modal>
  )
}

export function StaffPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { records, create, update, remove } = useStaff()
  const { records: timetable } = useTimetable()
  const { records: subjects } = useSubjects()
  const { sectionLabel } = useClassLookup()
  const [view, setView] = useState<DirectoryView>('table')
  // Assigned subjects and sections come from the timetable records, so they are always the real allocation.
  const assignment = (id: string) => {
    const slots = timetable.filter((t) => t.teacherId === id)
    return {
      subjects: [...new Set(slots.map((t) => subjects.find((s) => s.id === t.subjectId)?.name).filter((n): n is string => !!n))],
      sections: [...new Set(slots.map((t) => sectionLabel(t.classId, t.sectionId)))],
    }
  }
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<StaffMember | undefined>()
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState<StaffMember | null>(null)
  const rows = useMemo(() => records.filter((s) => (!dept || s.department === dept) && (!status || s.status === status) && (!q || `${s.name} ${s.empNo} ${s.designation}`.toLowerCase().includes(q.toLowerCase()))), [records, q, dept, status])
  const columns: Column<StaffMember>[] = [
    { key: 'n', header: 'Staff member', sortValue: (s) => s.name, render: (s) => <div className="flex items-center gap-3"><Avatar name={s.name} src={s.photo} /><div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted">{s.empNo}</p></div></div> },
    { key: 'd', header: 'Department', sortValue: (s) => s.department, render: (s) => s.department },
    { key: 'des', header: 'Designation', sortValue: (s) => s.designation, render: (s) => s.designation },
    { key: 'p', header: 'Phone', render: (s) => s.phone },
    { key: 'st', header: 'Status', sortValue: (s) => s.status, render: (s) => <StatusBadge tone={staffTone[s.status]}>{s.status}</StatusBadge> },
    { key: 'a', header: '', className: 'w-24 text-right', render: (s) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setOpen(true) }}><Pencil className="size-4" /></Button>
        <Button size="icon" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setToDelete(s)}><Trash2 className="size-4 text-danger-ink" /></Button>
      </div>
    ) },
  ]
  return (
    <>
      <PageHeader title="Staff" description="Teaching and non-teaching staff directory." actions={<><ExportButton disabled={rows.length === 0} onClick={() => downloadCsv('staff.csv', rows.map((s) => ({ 'Emp no': s.empNo, Name: s.name, Department: s.department, Designation: s.designation, Phone: s.phone, Email: s.email, Joined: s.joiningDate, Status: s.status })))} /><Button onClick={() => { setEditing(undefined); setOpen(true) }}><Plus className="size-4" /> Add staff</Button></>} />
      <StaffSummary />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search name, ID or designation" />
          <FilterDropdown label="Department" value={dept} onChange={setDept} options={departments.map((d) => ({ value: d, label: d }))} />
          <ViewToggle value={view} onChange={setView} />
          <FilterDropdown label="Status" value={status} onChange={setStatus} options={['Active', 'On Leave', 'Resigned'].map((d) => ({ value: d, label: d }))} />
        </Toolbar>
        {view === 'table' ? (
          <DataTable caption="Staff directory" rows={rows} columns={columns} onRowClick={(s) => navigate(`/staff/${s.id}`)} emptyTitle="No staff match" />
        ) : rows.length === 0 ? (
          <EmptyState icon={Briefcase} title="No staff match" description="Clear the search or filters, or add a new staff member." />
        ) : (
          <ul aria-label="Staff directory" className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((s) => {
              const a = assignment(s.id)
              return (
                <DirectoryCard key={s.id} name={s.name} photo={s.photo} subtitle={`${s.designation} · ${s.empNo}`} onOpen={() => navigate(`/staff/${s.id}`)}
                  badge={<StatusBadge tone={staffTone[s.status]}>{s.status}</StatusBadge>}
                  details={[{ icon: Briefcase, text: s.department }, { icon: Phone, text: s.phone }, { icon: Mail, text: s.email }, ...(a.sections.length ? [{ icon: Briefcase, text: `Teaches ${a.sections.length} section${a.sections.length === 1 ? '' : 's'}: ${a.sections.slice(0, 3).join(', ')}${a.sections.length > 3 ? '…' : ''}` }] : [])]}
                  chips={a.subjects}
                  actions={<>
                    <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setOpen(true) }}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setToDelete(s)}><Trash2 className="size-4 text-danger-ink" /></Button>
                  </>} />
              )
            })}
          </ul>
        )}
      </Card>
      <StaffFormModal open={open} onClose={() => setOpen(false)} staff={editing} onSave={(v) => {
        if (editing) update.mutate({ id: editing.id, patch: v }, { onSuccess: () => toast.success(`${v.name} updated`) })
        else create.mutate({ ...v, empNo: `EMP${1001 + records.length}` }, { onSuccess: () => toast.success(`${v.name} added`) })
        setOpen(false)
      }} />
      <ConfirmDialog open={!!toDelete} title="Delete staff member?" message={`${toDelete?.name} is removed from this browser’s demo data. To keep the record, set the status to Resigned instead.`} onCancel={() => setToDelete(null)}
        onConfirm={() => { remove.mutate([toDelete!.id], { onSuccess: () => toast.success('Staff member deleted') }); setToDelete(null) }} />
    </>
  )
}
