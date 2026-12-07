import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, parseISO } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { useClassLookup, useExams, useExamSlots, useSubjects } from '@/hooks/useSchoolData'
import type { Exam, ExamSlot } from '@/types/school'
import { examStatus } from './results'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }
const tone = { Upcoming: 'neutral', Ongoing: 'warning', Completed: 'success' } as const

const examSchema = z.object({
  name: z.string().trim().min(3, 'Enter the examination name'),
  type: z.enum(['Unit Test', 'Term Exam', 'Half Yearly', 'Annual']),
  startDate: z.string().min(1, 'Choose a start date'),
  endDate: z.string().min(1, 'Choose an end date'),
  maxMarks: z.string().regex(/^\d{1,3}$/, 'Enter maximum marks per subject'),
  passMarks: z.string().regex(/^\d{1,3}$/, 'Enter the pass mark'),
}).refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, { path: ['endDate'], message: 'End date cannot be before the start date' })
  .refine((v) => Number(v.passMarks) <= Number(v.maxMarks), { path: ['passMarks'], message: 'Pass mark cannot exceed maximum marks' })
type ExamValues = z.infer<typeof examSchema>

const slotSchema = z.object({ subjectId: z.string().min(1, 'Choose a subject'), date: z.string().min(1, 'Choose a date'), time: z.string().min(3, 'Enter the time, for example 9:00–11:00'), room: z.string().min(1, 'Enter a room or hall') })
type SlotValues = z.infer<typeof slotSchema>

export function ExamsTab() {
  const toast = useToast()
  const { records: exams, create, remove } = useExams()
  const { records: slots, create: createSlot, remove: removeSlot } = useExamSlots()
  const { records: subjects } = useSubjects()
  const { classes } = useClassLookup()
  const [examOpen, setExamOpen] = useState(false)
  const [slotOpen, setSlotOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Exam | null>(null)
  const [examId, setExamId] = useState('')
  const [classId, setClassId] = useState('')
  const activeExam = exams.find((e) => e.id === examId) ?? exams[0]
  const examClasses = classes.filter((c) => activeExam?.classIds.includes(c.id))
  const activeClass = examClasses.find((c) => c.id === classId) ?? examClasses[0]

  const examForm = useForm<ExamValues>({ resolver: zodResolver(examSchema) })
  const slotForm = useForm<SlotValues>({ resolver: zodResolver(slotSchema) })
  useEffect(() => { if (examOpen) examForm.reset({ name: '', type: 'Unit Test', startDate: '', endDate: '', maxMarks: '50', passMarks: '17' }) }, [examOpen, examForm])
  useEffect(() => { if (slotOpen) slotForm.reset({ subjectId: '', date: activeExam?.startDate ?? '', time: '9:00–11:00', room: 'Hall 1' }) }, [slotOpen, slotForm, activeExam])

  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Deleted subject'
  const schedule = slots.filter((s) => s.examId === activeExam?.id && s.classId === activeClass?.id).sort((a, b) => a.date.localeCompare(b.date))

  const examColumns: Column<Exam>[] = [
    { key: 'name', header: 'Examination', sortValue: (e) => e.name, render: (e) => <div><p className="font-semibold">{e.name}</p><p className="text-xs text-muted">{e.type}</p></div> },
    { key: 'dates', header: 'Dates', sortValue: (e) => e.startDate, render: (e) => `${fmt(e.startDate)} to ${fmt(e.endDate)}` },
    { key: 'marks', header: 'Marks', render: (e) => `${e.maxMarks} (pass ${e.passMarks})` },
    { key: 'status', header: 'Status', render: (e) => <StatusBadge tone={tone[examStatus(e) as keyof typeof tone]}>{examStatus(e)}</StatusBadge> },
    { key: 'a', header: '', className: 'w-16 text-right', render: (e) => <Button size="icon" variant="ghost" aria-label={`Delete ${e.name}`} onClick={() => setToDelete(e)}><Trash2 className="size-4 text-danger-ink" /></Button> },
  ]
  const slotColumns: Column<ExamSlot>[] = [
    { key: 'date', header: 'Date', sortValue: (s) => s.date, render: (s) => fmt(s.date) },
    { key: 'sub', header: 'Subject', sortValue: (s) => subjectName(s.subjectId), render: (s) => <span className="font-semibold">{subjectName(s.subjectId)}</span> },
    { key: 'time', header: 'Time', render: (s) => s.time },
    { key: 'room', header: 'Room', render: (s) => s.room },
    { key: 'a', header: '', className: 'w-16 text-right', render: (s) => <Button size="icon" variant="ghost" aria-label={`Remove ${subjectName(s.subjectId)} from timetable`} onClick={() => removeSlot.mutate([s.id], { onSuccess: () => toast.success('Removed from exam timetable') })}><Trash2 className="size-4 text-danger-ink" /></Button> },
  ]

  return (
    <div className="space-y-4">
      <Card>
        <Toolbar><h2 className="mr-auto font-bold">Examinations</h2><Button onClick={() => setExamOpen(true)}><Plus className="size-4" /> Add examination</Button></Toolbar>
        <DataTable caption="Examinations" rows={exams} columns={examColumns} onRowClick={(e) => setExamId(e.id)} emptyTitle="No examinations yet" emptyAction={<Button onClick={() => setExamOpen(true)}>Add examination</Button>} />
      </Card>
      {activeExam && (
        <Card>
          <Toolbar>
            <h2 className="mr-auto font-bold">Exam timetable</h2>
            <div className="w-56"><SelectField label="Examination" value={activeExam.id} onChange={(e) => { setExamId(e.target.value); setClassId('') }} options={exams.map((e) => ({ value: e.id, label: e.name }))} /></div>
            <div className="w-40"><SelectField label="Class" value={activeClass?.id ?? ''} onChange={(e) => setClassId(e.target.value)} options={examClasses.map((c) => ({ value: c.id, label: c.name }))} /></div>
            <Button variant="secondary" className="self-end" onClick={() => setSlotOpen(true)}><Plus className="size-4" /> Add paper</Button>
          </Toolbar>
          <DataTable caption="Exam timetable" rows={schedule} columns={slotColumns} emptyTitle="No papers scheduled" emptyDescription="Add the first paper for this class." />
        </Card>
      )}

      <Modal open={examOpen} onClose={() => setExamOpen(false)} title="Add examination" description="Applies to Class 1 and above." footer={<><Button variant="secondary" onClick={() => setExamOpen(false)}>Cancel</Button><Button onClick={examForm.handleSubmit((v) => {
        create.mutate({ name: v.name, type: v.type, startDate: v.startDate, endDate: v.endDate, maxMarks: Number(v.maxMarks), passMarks: Number(v.passMarks), classIds: classes.filter((c) => c.order >= 4).map((c) => c.id) }, { onSuccess: () => toast.success(`${v.name} added`) }); setExamOpen(false)
      })}>Add examination</Button></>}>
        <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
          <FormField label="Name" error={examForm.formState.errors.name?.message} {...examForm.register('name')} />
          <SelectField label="Type" options={['Unit Test', 'Term Exam', 'Half Yearly', 'Annual'].map((t) => ({ value: t, label: t }))} {...examForm.register('type')} />
          <DatePicker label="Start date" error={examForm.formState.errors.startDate?.message} {...examForm.register('startDate')} />
          <DatePicker label="End date" error={examForm.formState.errors.endDate?.message} {...examForm.register('endDate')} />
          <FormField label="Maximum marks per subject" inputMode="numeric" error={examForm.formState.errors.maxMarks?.message} {...examForm.register('maxMarks')} />
          <FormField label="Pass marks" inputMode="numeric" error={examForm.formState.errors.passMarks?.message} {...examForm.register('passMarks')} />
        </form>
      </Modal>
      <Modal open={slotOpen} onClose={() => setSlotOpen(false)} size="sm" title="Add paper" description={`${activeExam?.name ?? ''}, ${activeClass?.name ?? ''}`} footer={<><Button variant="secondary" onClick={() => setSlotOpen(false)}>Cancel</Button><Button onClick={slotForm.handleSubmit((v) => {
        if (!activeExam || !activeClass) return
        createSlot.mutate({ examId: activeExam.id, classId: activeClass.id, ...v }, { onSuccess: () => toast.success('Paper added') }); setSlotOpen(false)
      })}>Add paper</Button></>}>
        <form noValidate className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <SelectField label="Subject" placeholder="Choose subject" error={slotForm.formState.errors.subjectId?.message} options={subjects.filter((s) => activeClass && s.classIds.includes(activeClass.id)).map((s) => ({ value: s.id, label: s.name }))} {...slotForm.register('subjectId')} />
          <DatePicker label="Date" error={slotForm.formState.errors.date?.message} {...slotForm.register('date')} />
          <FormField label="Time" error={slotForm.formState.errors.time?.message} {...slotForm.register('time')} />
          <FormField label="Room or hall" error={slotForm.formState.errors.room?.message} {...slotForm.register('room')} />
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} title="Delete examination?" message={`${toDelete?.name} and its timetable are removed. Marks already entered stay in storage but will no longer be shown.`} onCancel={() => setToDelete(null)}
        onConfirm={() => { remove.mutate([toDelete!.id], { onSuccess: () => toast.success('Examination deleted') }); setToDelete(null); setExamId('') }} />
    </div>
  )
}
