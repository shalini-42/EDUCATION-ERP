import { HomeworkSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, isBefore, parseISO, startOfDay } from 'date-fns'
import { FileText, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { FileUploader } from '@/components/forms/Uploaders'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { useClassLookup, useHomework, useLearner, useStudents, useSubjects, useSubmissions } from '@/hooks/useSchoolData'
import { useAuth } from '@/features/auth/AuthContext'
import type { Doc, Homework, HomeworkSubmission } from '@/types/school'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }
const subTone = { Submitted: 'success', Late: 'warning', Pending: 'danger' } as const
const todayIso = () => format(new Date(), 'yyyy-MM-dd')

const schema = z.object({
  title: z.string().trim().min(3, 'Enter a title'),
  description: z.string().trim().min(5, 'Describe what students should do'),
  sectionId: z.string().min(1, 'Choose a class'),
  subjectId: z.string().min(1, 'Choose a subject'),
  dueDate: z.string().min(1, 'Choose a due date'),
}).refine((v) => !v.dueDate || v.dueDate >= todayIso(), { path: ['dueDate'], message: 'Due date cannot be in the past' })
type Values = z.infer<typeof schema>

export function HomeworkPage() {
  const toast = useToast()
  const { user } = useAuth()
  const { isLearner, student } = useLearner()
  const { records: homework, create, remove } = useHomework()
  const { records: submissions, upsert: upsertSub } = useSubmissions()
  const { records: students } = useStudents()
  const { records: subjects } = useSubjects()
  const { classes, sectionLabel, teacherName } = useClassLookup()
  const [q, setQ] = useState('')
  const [classId, setClassId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [docs, setDocs] = useState<Doc[]>([])
  const [detailId, setDetailId] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Homework | null>(null)
  const [feedback, setFeedback] = useState<Record<string, string>>({})
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  useEffect(() => { if (formOpen) { reset({ title: '', description: '', sectionId: '', subjectId: '', dueDate: '' }); setDocs([]) } }, [formOpen, reset])

  const canAssign = user?.role === 'teacher' || user?.role === 'institution_admin'
  const sections = useMemo(() => classes.flatMap((c) => c.sections.filter((s) => students.some((st) => st.sectionId === s.id)).map((s) => ({ value: s.id, label: `${c.name}-${s.name}`, classId: c.id }))), [classes, students])
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Deleted subject'
  const chosenSection = sections.find((s) => s.value === watch('sectionId'))

  const rows = homework.filter((h) => (!isLearner || h.sectionId === student?.sectionId) && (!classId || h.classId === classId) && (!subjectId || h.subjectId === subjectId) && (!q || h.title.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.dueDate.localeCompare(a.dueDate))
  const detail = homework.find((h) => h.id === detailId)
  const roster = detail ? students.filter((s) => s.sectionId === detail.sectionId && s.status === 'Active').sort((a, b) => a.rollNo - b.rollNo) : []
  const subFor = (hwId: string, stId: string) => submissions.find((s) => s.id === `${hwId}_${stId}`)
  const progress = (h: Homework) => {
    const r = students.filter((s) => s.sectionId === h.sectionId && s.status === 'Active')
    const done = r.filter((s) => { const x = subFor(h.id, s.id); return x && x.status !== 'Pending' }).length
    return `${done} of ${r.length}`
  }
  const overdue = (h: Homework) => isBefore(parseISO(h.dueDate), startOfDay(new Date()))

  const setSubmission = (h: Homework, stId: string, status: HomeworkSubmission['status']) => {
    const prev = subFor(h.id, stId)
    upsertSub.mutate([{ id: `${h.id}_${stId}`, homeworkId: h.id, studentId: stId, status, submittedOn: status === 'Pending' ? undefined : todayIso(), feedback: prev?.feedback ?? '' }])
  }
  const saveFeedback = (h: Homework, stId: string) => {
    const prev = subFor(h.id, stId)
    upsertSub.mutate([{ id: `${h.id}_${stId}`, homeworkId: h.id, studentId: stId, status: prev?.status ?? 'Pending', submittedOn: prev?.submittedOn, feedback: feedback[stId] ?? prev?.feedback ?? '' }], { onSuccess: () => toast.success('Feedback saved') })
  }

  const columns: Column<Homework>[] = [
    { key: 't', header: 'Homework', sortValue: (h) => h.title, render: (h) => <div><p className="font-semibold">{h.title}</p><p className="text-xs text-muted">{subjectName(h.subjectId)} · {sectionLabel(h.classId, h.sectionId)}</p></div> },
    { key: 'due', header: 'Due', sortValue: (h) => h.dueDate, render: (h) => <span className={overdue(h) ? 'font-semibold text-danger-ink' : ''}>{fmt(h.dueDate)}</span> },
    isLearner
      ? { key: 'mine', header: 'My status', render: (h) => { const x = student && subFor(h.id, student.id); return <StatusBadge tone={subTone[x?.status ?? 'Pending']}>{x?.status ?? 'Pending'}</StatusBadge> } }
      : { key: 'sub', header: 'Submitted', render: (h) => progress(h) },
    { key: 'f', header: 'Files', render: (h) => h.attachments.length || '—' },
    ...(canAssign ? [{ key: 'a', header: '', className: 'w-16 text-right', render: (h: Homework) => <div onClick={(e) => e.stopPropagation()}><Button size="icon" variant="ghost" aria-label={`Delete ${h.title}`} onClick={() => setToDelete(h)}><Trash2 className="size-4 text-danger-ink" /></Button></div> }] : []),
  ]

  return (
    <>
      <PageHeader title="Homework" description={isLearner ? 'Homework set for your class.' : 'Assign homework, track submissions and give feedback.'}
        actions={canAssign ? <Button onClick={() => setFormOpen(true)}><Plus className="size-4" /> Assign homework</Button> : undefined} />
      <HomeworkSummary />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search homework" />
          {!isLearner && <FilterDropdown label="Class" value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: c.name }))} />}
          <FilterDropdown label="Subject" value={subjectId} onChange={setSubjectId} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
        </Toolbar>
        <DataTable caption="Homework" rows={rows} columns={columns} onRowClick={(h) => setDetailId(h.id)} emptyTitle="No homework found" emptyDescription="Clear the filters, or assign new homework." />
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} size="md" title="Assign homework" footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button><Button onClick={handleSubmit((v) => {
        const sec = sections.find((s) => s.value === v.sectionId)!
        const teacherId = subjects.find((s) => s.id === v.subjectId)?.teacherId ?? 't1'
        create.mutate({ title: v.title, description: v.description, classId: sec.classId, sectionId: v.sectionId, subjectId: v.subjectId, teacherId, assignedOn: todayIso(), dueDate: v.dueDate, attachments: docs }, { onSuccess: () => toast.success('Homework assigned') }); setFormOpen(false)
      })}>Assign</Button></>}>
        <form noValidate className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <FormField label="Title" error={errors.title?.message} {...register('title')} />
          <TextareaField label="Instructions" error={errors.description?.message} {...register('description')} />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Class" placeholder="Choose" error={errors.sectionId?.message} options={sections} {...register('sectionId')} />
            <SelectField label="Subject" placeholder={chosenSection ? 'Choose' : 'Pick class first'} error={errors.subjectId?.message} options={subjects.filter((s) => chosenSection && s.classIds.includes(chosenSection.classId)).map((s) => ({ value: s.id, label: s.name }))} {...register('subjectId')} />
            <DatePicker label="Due date" min={todayIso()} error={errors.dueDate?.message} {...register('dueDate')} />
          </div>
          <FileUploader value={docs} onChange={setDocs} label="Attachments" />
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetailId(null)} size="lg" title={detail?.title ?? ''} description={detail ? `${subjectName(detail.subjectId)} · ${sectionLabel(detail.classId, detail.sectionId)} · due ${fmt(detail.dueDate)} · set by ${teacherName(detail.teacherId)}` : undefined}>
        {detail && (
          <div className="space-y-4">
            <p className="text-sm">{detail.description}</p>
            {detail.attachments.map((d) => <p key={d.name} className="flex items-center gap-2 text-sm"><FileText className="size-4 text-royal-ink" />{d.name}</p>)}
            {isLearner && student ? (
              <div className="rounded-xl bg-ice p-4 text-sm">
                <p className="font-semibold">Your submission: <StatusBadge tone={subTone[subFor(detail.id, student.id)?.status ?? 'Pending']}>{subFor(detail.id, student.id)?.status ?? 'Pending'}</StatusBadge></p>
                <p className="mt-2 text-muted">{subFor(detail.id, student.id)?.feedback || 'No teacher feedback yet.'}</p>
              </div>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {roster.map((s) => {
                  const x = subFor(detail.id, s.id)
                  return (
                    <li key={s.id} className="space-y-2 px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{s.name}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={subTone[x?.status ?? 'Pending']}>{x?.status ?? 'Pending'}</StatusBadge>
                          {canAssign && <select aria-label={`Submission status for ${s.name}`} value={x?.status ?? 'Pending'} onChange={(e) => setSubmission(detail, s.id, e.target.value as HomeworkSubmission['status'])} className="h-8 rounded-lg border border-line bg-white px-2 text-xs"><option>Pending</option><option>Submitted</option><option>Late</option></select>}
                        </div>
                      </div>
                      {canAssign && (
                        <div className="flex gap-2">
                          <input aria-label={`Feedback for ${s.name}`} placeholder="Feedback" value={feedback[s.id] ?? x?.feedback ?? ''} onChange={(e) => setFeedback({ ...feedback, [s.id]: e.target.value })} className="h-9 flex-1 rounded-lg border border-line px-3 text-sm focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15" />
                          <Button size="sm" variant="secondary" onClick={() => saveFeedback(detail, s.id)}>Save</Button>
                        </div>
                      )}
                      {!canAssign && x?.feedback && <p className="text-xs text-muted">{x.feedback}</p>}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!toDelete} title="Delete homework?" message={`“${toDelete?.title}” and its submissions are removed from this browser’s demo data.`} onCancel={() => setToDelete(null)}
        onConfirm={() => { remove.mutate([toDelete!.id], { onSuccess: () => toast.success('Homework deleted') }); setToDelete(null) }} />
    </>
  )
}
