import { TimetableSummary } from '@/features/summaries/ModuleSummaries'
import { useMemo, useState } from 'react'
import { AlertTriangle, Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Tabs } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { useClassLookup, useLearner, useStudents, useSubjects, useTimetable } from '@/hooks/useSchoolData'
import { useAuth } from '@/features/auth/AuthContext'
import { PERIODS } from '@/mocks/academic'
import { cn } from '@/lib/utils'
import { DAYS, type Day, type TimetableEntry } from '@/types/school'

interface EditTarget { day: Day; period: number; entry?: TimetableEntry }

export function TimetablePage() {
  const toast = useToast()
  const { user } = useAuth()
  const { isLearner, student } = useLearner()
  const { records: entries, upsert, remove } = useTimetable()
  const { records: subjects } = useSubjects()
  const { records: students } = useStudents()
  const { classes, teachers, teacherName } = useClassLookup()
  const [mode, setMode] = useState('class')
  const [sectionId, setSectionId] = useState('')
  const [teacherId, setTeacherId] = useState('t1')
  const [edit, setEdit] = useState<EditTarget | null>(null)
  const [form, setForm] = useState({ subjectId: '', teacherId: '', room: '' })

  const canEdit = user?.role === 'institution_admin'
  const sections = useMemo(() => classes.flatMap((c) => c.sections.filter((s) => students.some((st) => st.sectionId === s.id)).map((s) => ({ value: s.id, label: `${c.name}-${s.name}`, classId: c.id }))), [classes, students])
  const section = isLearner ? sections.find((s) => s.value === student?.sectionId) : sections.find((s) => s.value === sectionId) ?? sections[0]
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Deleted subject'
  const sectionName = (id: string) => sections.find((s) => s.value === id)?.label ?? id

  const conflicts = useMemo(() => {
    const out = new Map<string, string>()
    entries.forEach((e) => {
      const clash = entries.find((o) => o.id !== e.id && o.day === e.day && o.period === e.period && o.sectionId !== e.sectionId && (o.teacherId === e.teacherId || o.room === e.room))
      if (clash) out.set(e.id, clash.teacherId === e.teacherId ? `${teacherName(e.teacherId)} is also teaching ${sectionName(clash.sectionId)} at this time` : `${e.room} is also used by ${sectionName(clash.sectionId)} at this time`)
    })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, sections])

  const visible = mode === 'teacher' && !isLearner ? entries.filter((e) => e.teacherId === teacherId) : entries.filter((e) => e.sectionId === section?.value)
  const at = (day: Day, period: number) => visible.find((e) => e.day === day && e.period === period)
  const visibleConflicts = visible.filter((e) => conflicts.has(e.id)).length

  const open = (day: Day, period: number) => {
    if (!canEdit || mode === 'teacher' || !section) return
    const entry = at(day, period)
    setEdit({ day, period, entry })
    setForm({ subjectId: entry?.subjectId ?? '', teacherId: entry?.teacherId ?? '', room: entry?.room ?? '' })
  }
  const save = () => {
    if (!edit || !section || !form.subjectId || !form.teacherId || !form.room.trim()) return toast.error('Choose a subject and teacher, and enter a room.')
    upsert.mutate([{ id: `${section.value}_${edit.day}_${edit.period}`, sectionId: section.value, classId: section.classId, day: edit.day, period: edit.period, subjectId: form.subjectId, teacherId: form.teacherId, room: form.room.trim() }], { onSuccess: () => toast.success('Period saved') })
    setEdit(null)
  }
  const sectionSubjects = subjects.filter((s) => section && s.classIds.includes(section.classId))

  return (
    <>
      <PageHeader title="Timetable" description={isLearner ? `Weekly schedule for ${section?.label ?? ''}.` : canEdit ? 'Select a period to assign a subject, teacher and room. Clashes are flagged.' : 'Weekly schedules by class and teacher.'} />
      <TimetableSummary />
      {!isLearner && (
        <div className="flex flex-wrap items-end gap-3">
          <Tabs value={mode} onChange={setMode} tabs={[{ value: 'class', label: 'Class timetable' }, { value: 'teacher', label: 'Teacher timetable' }]} />
          {mode === 'class'
            ? <div className="w-44"><SelectField label="Class and section" value={section?.value ?? ''} onChange={(e) => setSectionId(e.target.value)} options={sections} /></div>
            : <div className="w-48"><SelectField label="Teacher" value={teacherId} onChange={(e) => setTeacherId(e.target.value)} options={teachers.map((t) => ({ value: t.id, label: t.name }))} /></div>}
        </div>
      )}
      {visibleConflicts > 0 ? (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger-ink"><AlertTriangle className="size-4" />{visibleConflicts} period{visibleConflicts === 1 ? '' : 's'} clash with another class. Look for the warning marks.</p>
      ) : (
        <p role="status" className="rounded-xl bg-success/10 px-4 py-2.5 text-sm font-medium text-success-ink">No clashes in this timetable.</p>
      )}
      <Card className="overflow-x-auto" tabIndex={0} role="region" aria-label="Weekly timetable, scrollable">
        <table className="w-full min-w-[780px] border-collapse text-sm">
          <caption className="sr-only">Weekly timetable</caption>
          <thead><tr className="bg-ice/70 text-xs text-muted"><th scope="col" className="w-28 px-3 py-3 text-left">Period</th>{DAYS.map((d) => <th key={d} scope="col" className="px-3 py-3 text-left">{d}</th>)}</tr></thead>
          <tbody>
            {PERIODS.map((p) => (
              <tr key={p.n} className="border-t border-line">
                <th scope="row" className="px-3 py-2 text-left"><span className="block font-bold">Period {p.n}</span><span className="text-xs font-normal text-muted">{p.time}</span></th>
                {DAYS.map((d) => {
                  const e = at(d, p.n)
                  const clash = e ? conflicts.get(e.id) : undefined
                  return (
                    <td key={d} className="p-1.5 align-top">
                      {e ? (
                        <button type="button" disabled={!canEdit || mode === 'teacher'} onClick={() => open(d, p.n)} title={clash} className={cn('w-full rounded-xl p-2.5 text-left transition-colors disabled:cursor-default', clash ? 'bg-danger/10 ring-1 ring-danger/40' : 'bg-sky-soft/70 enabled:hover:bg-sky-deep')}>
                          <span className="flex items-center justify-between gap-1 font-semibold text-royal-deep">{subjectName(e.subjectId)}{clash && <AlertTriangle aria-label="Clash" className="size-3.5 text-danger-ink" />}</span>
                          <span className="block text-xs text-muted">{mode === 'teacher' && !isLearner ? sectionName(e.sectionId) : teacherName(e.teacherId)}</span>
                          <span className="block text-xs text-muted">{e.room}</span>
                        </button>
                      ) : canEdit && mode === 'class' ? (
                        <button type="button" aria-label={`Add ${d} period ${p.n}`} onClick={() => open(d, p.n)} className="grid h-full min-h-[3.5rem] w-full place-items-center rounded-xl border border-dashed border-line text-muted hover:border-royal-bright hover:text-royal-ink"><Plus className="size-4" /></button>
                      ) : <div className="min-h-[3.5rem]" />}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} size="sm" title={edit ? `${edit.day}, period ${edit.period}` : ''} description={section?.label}
        footer={<>{edit?.entry && <Button variant="ghost" onClick={() => { remove.mutate([edit.entry!.id], { onSuccess: () => toast.success('Period cleared') }); setEdit(null) }}>Clear period</Button>}<Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save period</Button></>}>
        <div className="space-y-4">
          <SelectField label="Subject" placeholder="Choose subject" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value, teacherId: subjects.find((s) => s.id === e.target.value)?.teacherId ?? form.teacherId })} options={sectionSubjects.map((s) => ({ value: s.id, label: s.name }))} />
          <SelectField label="Teacher" placeholder="Choose teacher" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} options={teachers.map((t) => ({ value: t.id, label: t.name }))} />
          <FormField label="Room" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
        </div>
      </Modal>
    </>
  )
}
