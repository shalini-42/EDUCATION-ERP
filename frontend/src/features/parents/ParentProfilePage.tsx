import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Link2, Mail, Pencil, Phone, UserX } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, Breadcrumbs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { useClassLookup, useParents, useStudents } from '@/hooks/useSchoolData'
import { ParentFormModal } from './ParentsPage'

// Sample history; the real communication log arrives with the Communication module (Phase 5).
const history = [
  { id: 'm1', date: '28 Nov 2026', title: 'Circular: Winter school timings', channel: 'App notice' },
  { id: 'm2', date: '19 Nov 2026', title: 'Fee reminder: Term 2', channel: 'SMS (sample)' },
  { id: 'm3', date: '02 Nov 2026', title: 'Parent–teacher meeting invitation', channel: 'Email (sample)' },
]

export function ParentProfilePage() {
  const { id } = useParams()
  const toast = useToast()
  const { records, update, isLoading } = useParents()
  const { records: students, update: updateStudent } = useStudents()
  const { sectionLabel } = useClassLookup()
  const parent = records.find((p) => p.id === id)
  const [editOpen, setEditOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [studentId, setStudentId] = useState('')

  if (isLoading) return <p role="status" className="p-6 text-sm text-muted">Loading parent…</p>
  if (!parent) return <Card><EmptyState icon={UserX} title="Parent not found" description="This record may have been deleted." action={<Link to="/parents"><Button>Back to parents</Button></Link>} /></Card>

  const children = students.filter((s) => s.parentIds.includes(parent.id))
  const linkable = students.filter((s) => !s.parentIds.includes(parent.id))

  return (
    <>
      <Breadcrumbs items={[{ label: 'Parents', to: '/parents' }, { label: parent.name }]} />
      <PageHeader title={parent.name} description={`${parent.relation} · ${parent.occupation}`}
        actions={<><Button variant="secondary" onClick={() => { setStudentId(''); setLinkOpen(true) }}><Link2 className="size-4" /> Link a child</Button><Button onClick={() => setEditOpen(true)}><Pencil className="size-4" /> Edit</Button></>} />
      <Card tone="accent" className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar name={parent.name} size="lg" />
        <dl className="grid flex-1 gap-4 sm:grid-cols-3 text-sm">
          <div><dt className="flex items-center gap-1 text-xs text-muted"><Phone className="size-3" />Phone</dt><dd className="font-semibold">{parent.phone}</dd></div>
          <div><dt className="flex items-center gap-1 text-xs text-muted"><Mail className="size-3" />Email</dt><dd className="break-all font-semibold">{parent.email}</dd></div>
          <div><dt className="text-xs text-muted">Address</dt><dd className="font-semibold">{parent.address}</dd></div>
        </dl>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card tone="accent" className="p-5">
          <h2 className="font-bold">Children</h2>
          <ul className="mt-3 divide-y divide-line">
            {children.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div><Link to={`/students/${s.id}`} className="font-semibold text-royal-ink hover:underline">{s.name}</Link><p className="text-xs text-muted">{sectionLabel(s.classId, s.sectionId)} · {s.admissionNo}</p></div>
                <Button size="sm" variant="ghost" onClick={() => { updateStudent.mutate({ id: s.id, patch: { parentIds: s.parentIds.filter((x) => x !== parent.id) } }); toast.success(`${s.name} unlinked`) }}>Unlink</Button>
              </li>
            ))}
            {children.length === 0 && <li className="py-3 text-sm text-muted">No children linked yet.</li>}
          </ul>
        </Card>
        <Card tone="accent" className="p-5">
          <h2 className="font-bold">Communication history</h2>
          <p className="text-xs text-muted">Sample entries for the demo.</p>
          <ul className="mt-3 space-y-3">{history.map((h) => <li key={h.id} className="rounded-xl bg-ice px-4 py-3 text-sm"><p className="font-semibold">{h.title}</p><p className="text-xs text-muted">{h.date} · {h.channel}</p></li>)}</ul>
        </Card>
      </div>
      <ParentFormModal open={editOpen} onClose={() => setEditOpen(false)} parent={parent} onSave={(v) => { update.mutate({ id: parent.id, patch: v }, { onSuccess: () => toast.success('Parent updated') }); setEditOpen(false) }} />
      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} size="sm" title="Link a child" description={`Add a student to ${parent.name}.`}
        footer={<><Button variant="secondary" onClick={() => setLinkOpen(false)}>Cancel</Button><Button disabled={!studentId} onClick={() => {
          const s = students.find((x) => x.id === studentId)!
          updateStudent.mutate({ id: s.id, patch: { parentIds: [...s.parentIds, parent.id] } }, { onSuccess: () => toast.success(`${s.name} linked`) }); setLinkOpen(false)
        }}>Link student</Button></>}>
        <SelectField label="Student" placeholder="Choose a student" value={studentId} onChange={(e) => setStudentId(e.target.value)} options={linkable.map((s) => ({ value: s.id, label: `${s.name} (${sectionLabel(s.classId, s.sectionId)})` }))} />
      </Modal>
    </>
  )
}
