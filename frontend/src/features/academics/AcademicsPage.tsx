import { AcademicsSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput, Tabs, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { useClassLookup, useSubjects, useYears } from '@/hooks/useSchoolData'
import { CalendarTab, GradingTab } from './GradingCalendarTabs'
import { PromotionTab } from './PromotionTab'
import type { AcademicYear, Subject } from '@/types/school'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }

const yearSchema = z.object({
  label: z.string().regex(/^\d{4}-\d{2}$/, 'Use the format 2027-28'),
  startDate: z.string().min(1, 'Choose a start date'),
  endDate: z.string().min(1, 'Choose an end date'),
}).refine((v) => !v.startDate || !v.endDate || v.endDate > v.startDate, { path: ['endDate'], message: 'End date must be after the start date' })
type YearValues = z.infer<typeof yearSchema>

function YearsTab() {
  const toast = useToast()
  const { records, create, update, remove } = useYears()
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState<AcademicYear | null>(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<YearValues>({ resolver: zodResolver(yearSchema) })
  useEffect(() => { if (open) reset({ label: '', startDate: '', endDate: '' }) }, [open, reset])

  const makeCurrent = (y: AcademicYear) => {
    records.filter((r) => r.current && r.id !== y.id).forEach((r) => update.mutate({ id: r.id, patch: { current: false } }))
    update.mutate({ id: y.id, patch: { current: true } }, { onSuccess: () => toast.success(`${y.label} is now the current year`) })
  }
  const columns: Column<AcademicYear>[] = [
    { key: 'label', header: 'Academic year', sortValue: (y) => y.label, render: (y) => <span className="font-semibold">{y.label}</span> },
    { key: 'start', header: 'Starts', sortValue: (y) => y.startDate, render: (y) => fmt(y.startDate) },
    { key: 'end', header: 'Ends', render: (y) => fmt(y.endDate) },
    { key: 'status', header: 'Status', render: (y) => y.current ? <StatusBadge tone="success">Current</StatusBadge> : <StatusBadge>Not current</StatusBadge> },
    { key: 'a', header: '', className: 'text-right', render: (y) => (
      <div className="flex justify-end gap-1">
        {!y.current && <Button size="sm" variant="secondary" onClick={() => makeCurrent(y)}>Set as current</Button>}
        <Button size="icon" variant="ghost" aria-label={`Delete ${y.label}`} disabled={y.current} onClick={() => setToDelete(y)}><Trash2 className="size-4 text-danger-ink" /></Button>
      </div>
    ) },
  ]
  return (
    <Card>
      <Toolbar><p className="mr-auto text-sm text-muted">The current year is used across the app.</p><Button onClick={() => setOpen(true)}><Plus className="size-4" /> Add academic year</Button></Toolbar>
      <DataTable caption="Academic years" rows={records} columns={columns} emptyTitle="No academic years" emptyAction={<Button onClick={() => setOpen(true)}>Add academic year</Button>} />
      <Modal open={open} onClose={() => setOpen(false)} size="sm" title="Add academic year"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSubmit((v) => { create.mutate({ ...v, current: false }, { onSuccess: () => toast.success(`${v.label} added`) }); setOpen(false) })}>Add year</Button></>}>
        <form noValidate className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <FormField label="Label" placeholder="2027-28" error={errors.label?.message} {...register('label')} />
          <DatePicker label="Start date" error={errors.startDate?.message} {...register('startDate')} />
          <DatePicker label="End date" error={errors.endDate?.message} {...register('endDate')} />
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} title="Delete academic year?" message={`${toDelete?.label} is removed from this browser’s demo data.`} onCancel={() => setToDelete(null)}
        onConfirm={() => { remove.mutate([toDelete!.id], { onSuccess: () => toast.success('Academic year deleted') }); setToDelete(null) }} />
    </Card>
  )
}

const subjectSchema = z.object({
  name: z.string().trim().min(2, 'Enter the subject name'),
  code: z.string().trim().min(2, 'Enter a short code').max(6, 'Use 6 characters or fewer'),
  category: z.enum(['Core', 'Language', 'Elective', 'Co-curricular']),
  teacherId: z.string().optional(),
})
type SubjectValues = z.infer<typeof subjectSchema>

function SubjectsTab() {
  const toast = useToast()
  const { records, create, update, remove } = useSubjects()
  const { classes, teachers, teacherName } = useClassLookup()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Subject | undefined>()
  const [open, setOpen] = useState(false)
  const [classIds, setClassIds] = useState<string[]>([])
  const [classError, setClassError] = useState('')
  const [toDelete, setToDelete] = useState<Subject | null>(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<SubjectValues>({ resolver: zodResolver(subjectSchema) })

  const openForm = (s?: Subject) => {
    setEditing(s); setClassIds(s?.classIds ?? []); setClassError('')
    reset({ name: s?.name ?? '', code: s?.code ?? '', category: s?.category ?? 'Core', teacherId: s?.teacherId ?? '' })
    setOpen(true)
  }
  const submit = handleSubmit((v) => {
    if (classIds.length === 0) return setClassError('Allocate the subject to at least one class.')
    const data = { name: v.name, code: v.code.toUpperCase(), category: v.category, teacherId: v.teacherId || undefined, classIds }
    if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success(`${v.name} updated`) })
    else create.mutate(data, { onSuccess: () => toast.success(`${v.name} added`) })
    setOpen(false)
  })
  const rows = records.filter((s) => !q || `${s.name} ${s.code}`.toLowerCase().includes(q.toLowerCase()))
  const columns: Column<Subject>[] = [
    { key: 'name', header: 'Subject', sortValue: (s) => s.name, render: (s) => <div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted">{s.code}</p></div> },
    { key: 'cat', header: 'Category', sortValue: (s) => s.category, render: (s) => <StatusBadge>{s.category}</StatusBadge> },
    { key: 'classes', header: 'Classes', render: (s) => `${s.classIds.length} class${s.classIds.length === 1 ? '' : 'es'}` },
    { key: 'teacher', header: 'Teacher', render: (s) => teacherName(s.teacherId) },
    { key: 'a', header: '', className: 'w-24 text-right', render: (s) => (
      <div className="flex justify-end gap-1">
        <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => openForm(s)}><Pencil className="size-4" /></Button>
        <Button size="icon" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setToDelete(s)}><Trash2 className="size-4 text-danger-ink" /></Button>
      </div>
    ) },
  ]
  return (
    <Card>
      <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search subjects" /><Button className="ml-auto" onClick={() => openForm()}><Plus className="size-4" /> Add subject</Button></Toolbar>
      <DataTable caption="Subjects" rows={rows} columns={columns} emptyTitle="No subjects found" />
      <Modal open={open} onClose={() => setOpen(false)} size="md" title={editing ? 'Edit subject' : 'Add subject'} description="Allocate the subject to classes and a teacher."
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit}>{editing ? 'Save changes' : 'Add subject'}</Button></>}>
        <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Subject name" error={errors.name?.message} {...register('name')} />
            <FormField label="Code" error={errors.code?.message} {...register('code')} />
            <SelectField label="Category" options={['Core', 'Language', 'Elective', 'Co-curricular'].map((c) => ({ value: c, label: c }))} {...register('category')} />
            <SelectField label="Subject teacher" placeholder="Not assigned" options={teachers.map((t) => ({ value: t.id, label: t.name }))} {...register('teacherId')} />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Allocated classes</legend>
            <div className="flex flex-wrap gap-2">
              {classes.map((c) => {
                const on = classIds.includes(c.id)
                return (
                  <label key={c.id} className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-royal-bright/20 ${on ? 'border-royal bg-sky-soft text-royal-ink' : 'border-line text-muted hover:border-royal-bright/50'}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => setClassIds(on ? classIds.filter((x) => x !== c.id) : [...classIds, c.id])} />{c.name}
                  </label>
                )
              })}
            </div>
            {classError && <p role="alert" className="mt-1.5 text-xs font-medium text-danger-ink">{classError}</p>}
          </fieldset>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} title="Delete subject?" message={`${toDelete?.name} is removed from all classes in this browser’s demo data.`} onCancel={() => setToDelete(null)}
        onConfirm={() => { remove.mutate([toDelete!.id], { onSuccess: () => toast.success('Subject deleted') }); setToDelete(null) }} />
    </Card>
  )
}

export function AcademicsPage() {
  const [tab, setTab] = useState('years')
  return (
    <>
      <PageHeader title="Academics" description="Academic years, subjects, grading and the school calendar." />
      <AcademicsSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'years', label: 'Academic years' }, { value: 'subjects', label: 'Subjects & allocation' }, { value: 'grading', label: 'Grading' }, { value: 'calendar', label: 'Calendar & holidays' }, { value: 'promotion', label: 'Promotion rules' }]} />
      {tab === 'years' && <YearsTab />}
      {tab === 'subjects' && <SubjectsTab />}
      {tab === 'grading' && <GradingTab />}
      {tab === 'calendar' && <CalendarTab />}
      {tab === 'promotion' && <PromotionTab />}
    </>
  )
}
