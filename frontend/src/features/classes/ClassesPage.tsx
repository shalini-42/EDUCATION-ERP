import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Plus, UserCog } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { School, Users } from 'lucide-react'
import { useClassLookup, useClasses, useSchoolSettings, useStudents } from '@/hooks/useSchoolData'
import { cn } from '@/lib/utils'
import type { SchoolClass } from '@/types/school'

export function ClassesPage() {
  const toast = useToast()
  const { records, create, update } = useClasses()
  const { records: students } = useStudents()
  const { settings } = useSchoolSettings()
  const { classes, teachers, teacherName } = useClassLookup()
  const [classOpen, setClassOpen] = useState(false)
  const [className, setClassName] = useState('')
  const [sectionFor, setSectionFor] = useState<SchoolClass | null>(null)
  const [sectionName, setSectionName] = useState('')
  const [sectionTeacher, setSectionTeacher] = useState('')
  const [assign, setAssign] = useState<{ cls: SchoolClass; sectionId: string; teacherId: string } | null>(null)
  const [error, setError] = useState('')

  const active = students.filter((s) => s.status === 'Active')
  const strength = (sectionId: string) => active.filter((s) => s.sectionId === sectionId).length

  const addClass = () => {
    const name = className.trim()
    if (name.length < 2) return setError('Enter a class name, for example “Class 11 Science”.')
    if (records.some((c) => c.name.toLowerCase() === name.toLowerCase())) return setError('A class with this name already exists.')
    create.mutate({ name, order: Math.max(0, ...records.map((c) => c.order)) + 1, sections: [{ id: `c${Date.now()}a`, name: 'A', capacity: settings.defaultSectionCapacity }] }, { onSuccess: () => toast.success(`${name} created with section A`) })
    setClassOpen(false); setClassName(''); setError('')
  }
  const addSection = () => {
    const name = sectionName.trim().toUpperCase()
    if (!sectionFor) return
    if (!name) return setError('Enter a section name, for example “C”.')
    if (sectionFor.sections.some((s) => s.name === name)) return setError(`Section ${name} already exists in ${sectionFor.name}.`)
    update.mutate({ id: sectionFor.id, patch: { sections: [...sectionFor.sections, { id: `${sectionFor.id}${name.toLowerCase()}`, name, capacity: settings.defaultSectionCapacity, teacherId: sectionTeacher || undefined }] } }, { onSuccess: () => toast.success(`Section ${name} added to ${sectionFor.name}`) })
    setSectionFor(null); setSectionName(''); setSectionTeacher(''); setError('')
  }
  const saveAssign = () => {
    if (!assign) return
    update.mutate({ id: assign.cls.id, patch: { sections: assign.cls.sections.map((s) => (s.id === assign.sectionId ? { ...s, teacherId: assign.teacherId || undefined } : s)) } }, { onSuccess: () => toast.success('Class teacher updated') })
    setAssign(null)
  }
  const teacherOptions = teachers.map((t) => ({ value: t.id, label: t.name }))

  return (
    <>
      <PageHeader title="Classes & Sections" description="Class strength, sections and class teachers."
        actions={<Button onClick={() => { setError(''); setClassOpen(true) }}><Plus className="size-4" /> Create class</Button>} />
      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Classes" value={String(classes.length)} icon={School} />
        <StatCard label="Sections" value={String(classes.reduce((n, c) => n + c.sections.length, 0))} icon={Layers} />
        <StatCard label="Active students" value={String(active.length)} icon={Users} />
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {classes.map((c) => (
          <Card key={c.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div><h2 className="font-bold text-royal-deep">{c.name}</h2><p className="text-xs text-muted">{c.sections.reduce((n, s) => n + strength(s.id), 0)} students</p></div>
              <div className="flex gap-1">
                <Link to={`/classes/${c.id}`}><Button size="sm" variant="secondary">Details</Button></Link>
                <Button size="sm" variant="ghost" onClick={() => { setError(''); setSectionFor(c) }}>Add section</Button>
              </div>
            </div>
            <ul className="mt-3 space-y-3">
              {c.sections.map((s) => {
                const n = strength(s.id)
                return (
                  <li key={s.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">Section {s.name}</span>
                      <span className="text-xs text-muted">{n} / {s.capacity}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sky-soft"><div className={cn('h-full rounded-full', n / s.capacity > 0.9 ? 'bg-warning' : 'bg-royal-bright')} style={{ width: `${Math.min(100, (n / s.capacity) * 100)}%` }} /></div>
                    <button type="button" onClick={() => setAssign({ cls: c, sectionId: s.id, teacherId: s.teacherId ?? '' })} className="mt-1 inline-flex items-center gap-1 text-xs text-muted hover:text-royal-ink"><UserCog className="size-3.5" />{teacherName(s.teacherId)}</button>
                  </li>
                )
              })}
            </ul>
          </Card>
        ))}
      </div>

      <Modal open={classOpen} onClose={() => setClassOpen(false)} size="sm" title="Create class" description="A new class starts with section A."
        footer={<><Button variant="secondary" onClick={() => setClassOpen(false)}>Cancel</Button><Button onClick={addClass}>Create class</Button></>}>
        <FormField label="Class name" value={className} onChange={(e) => setClassName(e.target.value)} error={error} />
      </Modal>
      <Modal open={!!sectionFor} onClose={() => setSectionFor(null)} size="sm" title={`Add section to ${sectionFor?.name ?? ''}`}
        footer={<><Button variant="secondary" onClick={() => setSectionFor(null)}>Cancel</Button><Button onClick={addSection}>Add section</Button></>}>
        <div className="space-y-4">
          <FormField label="Section name" value={sectionName} onChange={(e) => setSectionName(e.target.value)} error={error} maxLength={3} />
          <SelectField label="Class teacher (optional)" placeholder="Not assigned" value={sectionTeacher} onChange={(e) => setSectionTeacher(e.target.value)} options={teacherOptions} />
        </div>
      </Modal>
      <Modal open={!!assign} onClose={() => setAssign(null)} size="sm" title="Assign class teacher"
        footer={<><Button variant="secondary" onClick={() => setAssign(null)}>Cancel</Button><Button onClick={saveAssign}>Save</Button></>}>
        {assign && <SelectField label="Class teacher" placeholder="Not assigned" value={assign.teacherId} onChange={(e) => setAssign({ ...assign, teacherId: e.target.value })} options={teacherOptions} />}
      </Modal>
    </>
  )
}
