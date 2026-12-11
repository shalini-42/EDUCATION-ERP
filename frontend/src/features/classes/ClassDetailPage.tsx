import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { School } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, Breadcrumbs, FilterDropdown, Toolbar } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { useClassLookup, useStudents, useSubjects } from '@/hooks/useSchoolData'
import type { Student } from '@/types/school'
import { statusTone } from '@/features/students/StudentsPage'

export function ClassDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { classes, teacherName, sectionLabel } = useClassLookup()
  const { records: students, update } = useStudents()
  const { records: subjects } = useSubjects()
  const cls = classes.find((c) => c.id === id)
  const [section, setSection] = useState('')
  const [move, setMove] = useState<Student | null>(null)
  const [target, setTarget] = useState('')

  if (!cls) return <Card><EmptyState icon={School} title="Class not found" description="It may have been removed." action={<Link to="/classes"><Button>Back to classes</Button></Link>} /></Card>

  const rows = students.filter((s) => s.classId === cls.id && (!section || s.sectionId === section))
  const classSubjects = subjects.filter((s) => s.classIds.includes(cls.id))
  const columns: Column<Student>[] = [
    { key: 'name', header: 'Student', sortValue: (s) => s.name, render: (s) => <div className="flex items-center gap-3"><Avatar name={s.name} src={s.photo} size="sm" /><span className="font-semibold">{s.name}</span></div> },
    { key: 'sec', header: 'Section', sortValue: (s) => s.sectionId, render: (s) => sectionLabel(s.classId, s.sectionId) },
    { key: 'roll', header: 'Roll no.', sortValue: (s) => s.rollNo, render: (s) => s.rollNo },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge tone={statusTone[s.status]}>{s.status}</StatusBadge> },
    { key: 'a', header: '', className: 'text-right', render: (s) => <div onClick={(e) => e.stopPropagation()}><Button size="sm" variant="ghost" onClick={() => { setMove(s); setTarget(s.sectionId) }}>Change section</Button></div> },
  ]

  return (
    <>
      <Breadcrumbs items={[{ label: 'Classes & Sections', to: '/classes' }, { label: cls.name }]} />
      <PageHeader title={cls.name} description={`${rows.length} students shown · ${cls.sections.length} section(s)`} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card tone="accent" className="p-5 lg:col-span-1">
          <h2 className="font-bold">Sections</h2>
          <ul className="mt-3 divide-y divide-line text-sm">{cls.sections.map((s) => <li key={s.id} className="flex justify-between py-2.5"><span className="font-semibold">Section {s.name}</span><span className="text-muted">{teacherName(s.teacherId)}</span></li>)}</ul>
          <h2 className="mt-5 font-bold">Subjects</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">{classSubjects.length ? classSubjects.map((s) => <StatusBadge key={s.id}>{s.name}</StatusBadge>) : <p className="text-sm text-muted">No subjects allocated yet.</p>}</div>
        </Card>
        <Card className="lg:col-span-2">
          <Toolbar><FilterDropdown label="Section" value={section} onChange={setSection} options={cls.sections.map((s) => ({ value: s.id, label: `Section ${s.name}` }))} /></Toolbar>
          <DataTable caption={`${cls.name} students`} rows={rows} columns={columns} onRowClick={(s) => navigate(`/students/${s.id}`)} emptyTitle="No students in this class" emptyDescription="Add students from the Students page." />
        </Card>
      </div>
      <Modal open={!!move} onClose={() => setMove(null)} size="sm" title="Change section" description={move?.name}
        footer={<><Button variant="secondary" onClick={() => setMove(null)}>Cancel</Button><Button onClick={() => { update.mutate({ id: move!.id, patch: { sectionId: target } }, { onSuccess: () => toast.success('Section updated') }); setMove(null) }}>Save</Button></>}>
        <SelectField label="Section" value={target} onChange={(e) => setTarget(e.target.value)} options={cls.sections.map((s) => ({ value: s.id, label: `Section ${s.name}` }))} />
      </Modal>
    </>
  )
}
