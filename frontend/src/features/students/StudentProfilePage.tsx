import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRightLeft, FileText, GraduationCap, Pencil, Printer } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, Breadcrumbs, Tabs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/dialogs/Modal'
import { SelectField, TextareaField } from '@/components/ui/Input'
import { useClassLookup, useParents, useStudents } from '@/hooks/useSchoolData'
import { format, parseISO } from 'date-fns'
import { StudentFormModal, type StudentDraft } from './StudentFormModal'
import { statusTone } from './StudentsPage'
import { UserX } from 'lucide-react'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }

/** Deterministic demo attendance so the history looks stable between visits. Phase 3 replaces it with real records. */
function demoAttendance(seed: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const total = 22
    const absent = (seed * (i + 3)) % 4
    return { month: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'][i], present: total - absent, absent, total }
  })
}

export function StudentProfilePage() {
  const { id } = useParams()
  const toast = useToast()
  const { records, update, isLoading } = useStudents()
  const { records: parents } = useParents()
  const { classes, sectionLabel } = useClassLookup()
  const student = records.find((s) => s.id === id)
  const [tab, setTab] = useState('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [promoteOpen, setPromoteOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState('')
  const attendance = useMemo(() => demoAttendance(Number(id?.replace(/\D/g, '')) || 1), [id])

  if (isLoading) return <p role="status" className="p-6 text-sm text-muted">Loading student…</p>
  if (!student) return <Card><EmptyState icon={UserX} title="Student not found" description="This record may have been deleted." action={<Link to="/students"><Button>Back to students</Button></Link>} /></Card>

  const linked = parents.filter((p) => student.parentIds.includes(p.id))
  const cls = classes.find((c) => c.id === student.classId)
  const nextClass = classes.find((c) => c.order === (cls?.order ?? 0) + 1)
  const totalPresent = attendance.reduce((n, a) => n + a.present, 0)
  const totalDays = attendance.reduce((n, a) => n + a.total, 0)

  const save = (d: StudentDraft) => { update.mutate({ id: student.id, patch: d }, { onSuccess: () => toast.success('Student updated') }); setEditOpen(false) }
  const promote = () => {
    if (!nextClass) return
    const section = nextClass.sections[0]
    update.mutate({ id: student.id, patch: {
      classId: nextClass.id, sectionId: section.id,
      academicHistory: [{ year: '2026-27', className: cls?.name ?? '', result: 'Promoted' }, ...student.academicHistory],
    } }, { onSuccess: () => toast.success(`${student.name} promoted to ${nextClass.name}-${section.name}`) })
    setPromoteOpen(false)
  }
  const transfer = () => {
    update.mutate({ id: student.id, patch: { status: 'Transferred' } }, { onSuccess: () => toast.success(`${student.name} marked as transferred`) })
    setTransferOpen(false); setReason('')
  }

  return (
    <>
      <Breadcrumbs items={[{ label: 'Students', to: '/students' }, { label: student.name }]} />
      <PageHeader title={student.name} description={`${student.admissionNo} · ${sectionLabel(student.classId, student.sectionId)}`}
        actions={<>
          <Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" /> Print</Button>
          <Button variant="secondary" onClick={() => { setTarget(nextClass?.id ?? ''); setPromoteOpen(true) }} disabled={!nextClass || student.status !== 'Active'}><GraduationCap className="size-4" /> Promote</Button>
          <Button variant="secondary" onClick={() => setTransferOpen(true)} disabled={student.status !== 'Active'}><ArrowRightLeft className="size-4" /> Transfer</Button>
          <Button onClick={() => setEditOpen(true)}><Pencil className="size-4" /> Edit</Button>
        </>} />

      <Card tone="accent" className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <Avatar name={student.name} src={student.photo} size="lg" />
        <dl className="grid flex-1 gap-4 sm:grid-cols-4">
          {[['Class', sectionLabel(student.classId, student.sectionId)], ['Roll number', String(student.rollNo)], ['Date of birth', fmt(student.dob)], ['Admitted', fmt(student.admittedOn)]].map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        <StatusBadge tone={statusTone[student.status]}>{student.status}</StatusBadge>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Overview' }, { value: 'attendance', label: 'Attendance' }, { value: 'academic', label: 'Academic history' }, { value: 'documents', label: 'Documents' }]} />

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card tone="accent" className="p-5">
            <h2 className="font-bold">Parents and guardians</h2>
            <ul className="mt-3 divide-y divide-line">
              {linked.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div><Link to={`/parents/${p.id}`} className="font-semibold text-royal-ink hover:underline">{p.name}</Link><p className="text-xs text-muted">{p.relation} · {p.occupation}</p></div>
                  <span className="text-sm text-muted">{p.phone}</span>
                </li>
              ))}
              {linked.length === 0 && <li className="py-3 text-sm text-muted">No parent linked yet.</li>}
            </ul>
          </Card>
          <Card tone="accent" className="p-5">
            <h2 className="font-bold">Address and contact</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-xs text-muted">Address</dt><dd>{student.address}, {student.city} {student.pincode}</dd></div>
              <div><dt className="text-xs text-muted">Phone</dt><dd>{student.phone}</dd></div>
              <div><dt className="text-xs text-muted">Gender</dt><dd>{student.gender}</dd></div>
            </dl>
          </Card>
        </div>
      )}

      {tab === 'attendance' && (
        <Card tone="accent" className="p-5">
          <div className="flex items-baseline justify-between"><h2 className="font-bold">Attendance history</h2><p className="text-sm font-semibold text-success-ink">{Math.round((totalPresent / totalDays) * 100)}% overall</p></div>
          <p className="text-xs text-muted">Sample data. Real daily attendance is built in Phase 3.</p>
          <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Monthly attendance, scrollable">
            <table className="w-full min-w-[420px] text-sm">
              <caption className="sr-only">Monthly attendance</caption>
              <thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-2">Month</th><th scope="col">Present</th><th scope="col">Absent</th><th scope="col">Percentage</th></tr></thead>
              <tbody className="divide-y divide-line">
                {attendance.map((a) => <tr key={a.month}><td className="py-2.5 font-semibold">{a.month}</td><td>{a.present}</td><td>{a.absent}</td><td>{Math.round((a.present / a.total) * 100)}%</td></tr>)}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'academic' && (
        <Card tone="accent" className="p-5">
          <h2 className="font-bold">Academic history</h2>
          {student.academicHistory.length === 0 ? <p className="mt-3 text-sm text-muted">No earlier records. This student joined this year.</p> : (
            <ol className="mt-4 space-y-3">
              {student.academicHistory.map((h, i) => (
                <li key={`${h.year}-${i}`} className="flex items-center justify-between rounded-xl bg-ice px-4 py-3 text-sm">
                  <div><p className="font-semibold">{h.className}</p><p className="text-xs text-muted">{h.year}</p></div>
                  <p className="font-medium">{h.result}</p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      {tab === 'documents' && (
        <Card tone="accent" className="p-5">
          <h2 className="font-bold">Documents</h2>
          {student.documents.length === 0 ? <p className="mt-3 text-sm text-muted">No documents recorded. Add them with Edit.</p> : (
            <ul className="mt-3 space-y-2">
              {student.documents.map((d, i) => <li key={`${d.name}-${i}`} className="flex items-center gap-2 rounded-lg bg-ice px-3 py-2 text-sm"><FileText className="size-4 text-royal-ink" />{d.name}<span className="ml-auto text-xs text-muted">{Math.max(1, Math.round(d.size / 1024))} KB</span></li>)}
            </ul>
          )}
        </Card>
      )}

      <StudentFormModal open={editOpen} onClose={() => setEditOpen(false)} student={student} onSave={save} />
      <Modal open={promoteOpen} onClose={() => setPromoteOpen(false)} size="sm" title="Promote student" description={`${student.name} moves from ${cls?.name} to the next class.`}
        footer={<><Button variant="secondary" onClick={() => setPromoteOpen(false)}>Cancel</Button><Button onClick={promote}>Promote</Button></>}>
        <SelectField label="New class" value={target} onChange={(e) => setTarget(e.target.value)} options={nextClass ? [{ value: nextClass.id, label: `${nextClass.name} (section ${nextClass.sections[0].name})` }] : []} disabled />
      </Modal>
      <Modal open={transferOpen} onClose={() => setTransferOpen(false)} size="sm" title="Transfer student" description="The student stays on record with the status Transferred."
        footer={<><Button variant="secondary" onClick={() => setTransferOpen(false)}>Cancel</Button><Button onClick={transfer}>Mark as transferred</Button></>}>
        <TextareaField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </>
  )
}
