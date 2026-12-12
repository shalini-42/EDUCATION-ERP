import { StudentsSummary } from '@/features/summaries/ModuleSummaries'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { SelectField } from '@/components/ui/Input'
import { downloadCsv } from '@/lib/csv'
import { useClassLookup, useParents, useStudents } from '@/hooks/useSchoolData'
import { DirectoryCard, ViewToggle, type DirectoryView } from '@/components/common/DirectoryCard'
import { EmptyState } from '@/components/common/EmptyState'
import { GraduationCap } from 'lucide-react'
import type { Student, StudentStatus } from '@/types/school'
import { StudentFormModal, type StudentDraft } from './StudentFormModal'

export const statusTone = { Active: 'success', Transferred: 'warning', Alumni: 'neutral', Inactive: 'danger' } as const

export function StudentsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { records, create, update, remove } = useStudents()
  const { classes, sectionLabel } = useClassLookup()
  const { records: parents } = useParents()
  const [view, setView] = useState<DirectoryView>('table')
  const [q, setQ] = useState('')
  const [classId, setClassId] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [editing, setEditing] = useState<Student | undefined>()
  const [formOpen, setFormOpen] = useState(false)
  const [toDelete, setToDelete] = useState<string[] | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkStatus, setBulkStatus] = useState<StudentStatus>('Active')

  const rows = useMemo(() => records.filter((s) =>
    (!classId || s.classId === classId) && (!status || s.status === status) &&
    (!q || `${s.name} ${s.admissionNo}`.toLowerCase().includes(q.toLowerCase())),
  ), [records, q, classId, status])

  const columns: Column<Student>[] = [
    { key: 'name', header: 'Student', sortValue: (s) => s.name, render: (s) => (
      <div className="flex items-center gap-3"><Avatar name={s.name} src={s.photo} /><div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted">{s.admissionNo}</p></div></div>
    ) },
    { key: 'class', header: 'Class', sortValue: (s) => sectionLabel(s.classId, s.sectionId), render: (s) => sectionLabel(s.classId, s.sectionId) },
    { key: 'roll', header: 'Roll no.', sortValue: (s) => s.rollNo, render: (s) => s.rollNo },
    { key: 'phone', header: 'Phone', render: (s) => s.phone },
    { key: 'status', header: 'Status', sortValue: (s) => s.status, render: (s) => <StatusBadge tone={statusTone[s.status]}>{s.status}</StatusBadge> },
    { key: 'actions', header: '', className: 'w-24 text-right', render: (s) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setFormOpen(true) }}><Pencil className="size-4" /></Button>
        <Button size="icon" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setToDelete([s.id])}><Trash2 className="size-4 text-danger-ink" /></Button>
      </div>
    ) },
  ]

  const save = (draft: StudentDraft) => {
    if (editing) {
      update.mutate({ id: editing.id, patch: draft }, { onSuccess: () => toast.success(`${draft.name} updated`) })
    } else {
      const next = 1001 + records.length + 1
      create.mutate({ ...draft, admissionNo: `SVM/2026/${next}`, admittedOn: new Date().toISOString().slice(0, 10), academicHistory: [] }, { onSuccess: () => toast.success(`${draft.name} added`) })
    }
    setFormOpen(false)
  }

  const exportCsv = () => downloadCsv('students.csv', rows.map((s) => ({ 'Admission no': s.admissionNo, Name: s.name, Gender: s.gender, DOB: s.dob, Class: sectionLabel(s.classId, s.sectionId), 'Roll no': s.rollNo, Phone: s.phone, Status: s.status })))

  return (
    <>
      <PageHeader title="Students" description="Everyone enrolled at the school, with class, contact and status."
        actions={<><ExportButton onClick={exportCsv} disabled={rows.length === 0} /><Button onClick={() => { setEditing(undefined); setFormOpen(true) }}><Plus className="size-4" /> Add student</Button></>} />
      <StudentsSummary />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search by name or admission no." />
          <FilterDropdown label="Class" value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
          <FilterDropdown label="Status" value={status} onChange={setStatus} options={['Active', 'Transferred', 'Alumni', 'Inactive'].map((s) => ({ value: s, label: s }))} />
          <ViewToggle value={view} onChange={(v) => { setView(v); setSelected([]) }} />
          {view === 'table' && selected.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-royal-ink">{selected.length} selected</span>
              <Button size="sm" variant="secondary" onClick={() => setBulkOpen(true)}>Change status</Button>
              <Button size="sm" variant="danger" onClick={() => setToDelete(selected)}>Delete</Button>
            </div>
          )}
        </Toolbar>
        {view === 'table' ? (
          <DataTable caption="Students" rows={rows} columns={columns} selectable selected={selected} onSelectedChange={setSelected} onRowClick={(s) => navigate(`/students/${s.id}`)}
            emptyTitle="No students match" emptyDescription="Clear the search or filters, or add a new student." />
        ) : rows.length === 0 ? (
          <EmptyState icon={GraduationCap} title="No students match" description="Clear the search or filters, or add a new student." />
        ) : (
          <ul aria-label="Student directory" className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((s) => (
              <DirectoryCard key={s.id} name={s.name} photo={s.photo} subtitle={`${s.admissionNo} · Roll ${s.rollNo}`} onOpen={() => navigate(`/students/${s.id}`)}
                badge={<StatusBadge tone={statusTone[s.status]}>{s.status}</StatusBadge>}
                details={[{ icon: MapPin, text: sectionLabel(s.classId, s.sectionId) }, { icon: Users, text: parents.find((p) => s.parentIds.includes(p.id))?.name ?? 'Parent not linked' }, { icon: Phone, text: s.phone }]}
                actions={<>
                  <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setFormOpen(true) }}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setToDelete([s.id])}><Trash2 className="size-4 text-danger-ink" /></Button>
                </>} />
            ))}
          </ul>
        )}
      </Card>

      <StudentFormModal open={formOpen} onClose={() => setFormOpen(false)} student={editing} onSave={save} />
      <ConfirmDialog open={!!toDelete} title="Delete students?" message={`This removes ${toDelete?.length ?? 0} student record(s) from this browser’s demo data.`}
        onCancel={() => setToDelete(null)} onConfirm={() => { remove.mutate(toDelete ?? [], { onSuccess: () => toast.success('Student record(s) deleted') }); setSelected([]); setToDelete(null) }} />
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} size="sm" title="Change status" description={`Applies to ${selected.length} students.`}
        footer={<><Button variant="secondary" onClick={() => setBulkOpen(false)}>Cancel</Button><Button onClick={() => {
          selected.forEach((id) => update.mutate({ id, patch: { status: bulkStatus } }))
          toast.success(`Status set to ${bulkStatus} for ${selected.length} students`); setSelected([]); setBulkOpen(false)
        }}>Apply</Button></>}>
        <SelectField label="New status" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as StudentStatus)} options={['Active', 'Transferred', 'Alumni', 'Inactive'].map((s) => ({ value: s, label: s }))} />
      </Modal>
    </>
  )
}
