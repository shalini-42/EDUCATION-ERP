import { useMemo, useState } from 'react'
import { Save } from 'lucide-react'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/Input'
import { EmptyState } from '@/components/common/EmptyState'
import { ClipboardList } from 'lucide-react'
import { useClassLookup, useExams, useMarks, useStudents, useSubjects } from '@/hooks/useSchoolData'
import type { Exam, MarkRecord } from '@/types/school'

function Entry({ exam, sectionId, subjectId }: { exam: Exam; sectionId: string; subjectId: string }) {
  const toast = useToast()
  const { records: students } = useStudents()
  const { records: marks, upsert } = useMarks()
  const roster = students.filter((s) => s.sectionId === sectionId && s.status === 'Active').sort((a, b) => a.rollNo - b.rollNo)
  const saved = (id: string) => marks.find((m) => m.id === `${exam.id}_${id}_${subjectId}`)?.marks
  const [draft, setDraft] = useState<Record<string, string>>({})
  const value = (id: string) => draft[id] ?? (saved(id) !== undefined ? String(saved(id)) : '')
  const errorFor = (id: string) => {
    const v = value(id)
    if (v === '') return ''
    if (!/^\d+(\.\d)?$/.test(v)) return 'Enter a number'
    return Number(v) > exam.maxMarks ? `Maximum is ${exam.maxMarks}` : ''
  }
  const hasErrors = roster.some((s) => errorFor(s.id))

  const save = () => {
    const records: MarkRecord[] = roster.filter((s) => value(s.id) !== '').map((s) => ({ id: `${exam.id}_${s.id}_${subjectId}`, examId: exam.id, studentId: s.id, subjectId, marks: Number(value(s.id)) }))
    upsert.mutate(records, { onSuccess: () => { setDraft({}); toast.success(`Marks saved for ${records.length} students`) } })
  }
  if (roster.length === 0) return <Card><EmptyState icon={ClipboardList} title="No students in this section" description="Choose another section." /></Card>
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <p className="text-sm text-muted">Out of {exam.maxMarks}. Leave blank if the student was absent or not yet marked.</p>
        <Button className="ml-auto" size="sm" onClick={save} disabled={hasErrors}><Save className="size-4" /> Save marks</Button>
      </div>
      <ul className="divide-y divide-line">
        {roster.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div><p className="text-sm font-semibold">{s.name}</p><p className="text-xs text-muted">Roll {s.rollNo}</p></div>
            <div className="w-32">
              <input aria-label={`Marks for ${s.name}`} inputMode="decimal" value={value(s.id)} aria-invalid={!!errorFor(s.id)} onChange={(e) => setDraft({ ...draft, [s.id]: e.target.value })}
                className="h-10 w-full rounded-xl border border-line bg-white px-3 text-right text-sm focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15 aria-[invalid=true]:border-danger" />
              {errorFor(s.id) && <p role="alert" className="mt-0.5 text-right text-xs text-danger-ink">{errorFor(s.id)}</p>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function MarksTab() {
  const { records: exams } = useExams()
  const { classes } = useClassLookup()
  const { records: subjects } = useSubjects()
  const { records: students } = useStudents()
  const [examId, setExamId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const exam = exams.find((e) => e.id === examId) ?? exams[0]
  const sections = useMemo(() => classes.filter((c) => exam?.classIds.includes(c.id)).flatMap((c) => c.sections.filter((s) => students.some((st) => st.sectionId === s.id)).map((s) => ({ value: s.id, label: `${c.name}-${s.name}`, classId: c.id }))), [classes, exam, students])
  const section = sections.find((s) => s.value === sectionId) ?? sections[0]
  const subjectOptions = subjects.filter((s) => section && s.classIds.includes(section.classId) && s.category !== 'Co-curricular')
  const subject = subjectOptions.find((s) => s.id === subjectId) ?? subjectOptions[0]
  if (!exam) return <Card><EmptyState icon={ClipboardList} title="No examinations" description="Add an examination first." /></Card>
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="w-56"><SelectField label="Examination" value={exam.id} onChange={(e) => setExamId(e.target.value)} options={exams.map((e) => ({ value: e.id, label: e.name }))} /></div>
        <div className="w-44"><SelectField label="Class and section" value={section?.value ?? ''} onChange={(e) => { setSectionId(e.target.value); setSubjectId('') }} options={sections} /></div>
        <div className="w-48"><SelectField label="Subject" value={subject?.id ?? ''} onChange={(e) => setSubjectId(e.target.value)} options={subjectOptions.map((s) => ({ value: s.id, label: s.name }))} /></div>
      </div>
      {section && subject && <Entry key={`${exam.id}_${section.value}_${subject.id}`} exam={exam} sectionId={section.value} subjectId={subject.id} />}
    </div>
  )
}
