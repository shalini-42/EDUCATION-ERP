import { useMemo, useState } from 'react'
import { CheckCircle2, ClipboardCheck, FileText, Plus, UserCheck, XCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { ExportButton, FilterDropdown, SearchInput, Tabs, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { useAdmissions, useClasses, useParents, useStudents } from '@/hooks/useSchoolData'
import type { Admission, AdmissionStatus } from '@/types/school'
import { AdmissionFormModal, type AdmissionDraft } from './AdmissionFormModal'

const tone = { New: 'neutral', 'Under Review': 'warning', Approved: 'success', Rejected: 'danger', Enrolled: 'success' } as const
const statuses: AdmissionStatus[] = ['New', 'Under Review', 'Approved', 'Rejected', 'Enrolled']
const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }

export function AdmissionsPage() {
  const toast = useToast()
  const { records, create, update, remove } = useAdmissions()
  const { records: classes } = useClasses()
  const { records: students, create: createStudent } = useStudents()
  const { create: createParent } = useParents()
  const [tab, setTab] = useState('Application')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const detail = records.find((r) => r.id === detailId)
  const counts = useMemo(() => Object.fromEntries(statuses.map((s) => [s, records.filter((r) => r.status === s).length])) as Record<AdmissionStatus, number>, [records])
  const byClass = useMemo(() => {
    const m = new Map<string, number>()
    records.forEach((r) => m.set(r.classApplied, (m.get(r.classApplied) ?? 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [records])

  const rows = records.filter((r) => r.kind === tab && (!status || r.status === status) && (!q || `${r.applicantName} ${r.guardianName}`.toLowerCase().includes(q.toLowerCase())))

  const columns: Column<Admission>[] = [
    { key: 'name', header: 'Applicant', sortValue: (r) => r.applicantName, render: (r) => <div><p className="font-semibold">{r.applicantName}</p><p className="text-xs text-muted">Guardian: {r.guardianName}</p></div> },
    { key: 'class', header: 'Class applied', sortValue: (r) => r.classApplied, render: (r) => r.classApplied },
    { key: 'date', header: 'Applied on', sortValue: (r) => r.appliedOn, render: (r) => fmt(r.appliedOn) },
    { key: 'docs', header: 'Documents', render: (r) => r.documents.length },
    { key: 'status', header: 'Status', sortValue: (r) => r.status, render: (r) => <StatusBadge tone={tone[r.status]}>{r.status}</StatusBadge> },
  ]

  const setStatusOf = (r: Admission, next: AdmissionStatus) =>
    update.mutate({ id: r.id, patch: { status: next } }, { onSuccess: () => toast.success(`${r.applicantName} marked as ${next}`) })

  const enroll = (r: Admission) => {
    const cls = classes.find((c) => c.name === r.classApplied)
    if (!cls) return toast.error(`Class “${r.classApplied}” does not exist. Create it in Classes & Sections first.`)
    const section = cls.sections[0]
    createParent.mutate(
      { name: r.guardianName, relation: 'Guardian', phone: r.phone, email: r.email, occupation: 'Not provided', address: 'Not provided' },
      { onSuccess: (parent) => {
        createStudent.mutate({
          admissionNo: `SVM/2026/${1001 + students.length + 1}`, name: r.applicantName, gender: r.gender, dob: r.dob, classId: cls.id, sectionId: section.id,
          rollNo: students.filter((s) => s.sectionId === section.id).length + 1, status: 'Active', parentIds: [parent.id], phone: r.phone,
          address: 'Not provided', city: 'Pune', pincode: '411001', documents: r.documents, admittedOn: new Date().toISOString().slice(0, 10), academicHistory: [],
        }, { onSuccess: () => { setStatusOf(r, 'Enrolled'); toast.success(`${r.applicantName} enrolled in ${cls.name}-${section.name}`) } })
      } },
    )
    setDetailId(null)
  }

  const save = (d: AdmissionDraft) => {
    create.mutate({ ...d, status: 'New', appliedOn: new Date().toISOString().slice(0, 10) }, { onSuccess: () => toast.success(`${d.kind} recorded for ${d.applicantName}`) })
    setTab(d.kind); setFormOpen(false)
  }

  const exportCsv = () => downloadCsv('admissions.csv', records.map((r) => ({ Type: r.kind, Applicant: r.applicantName, Class: r.classApplied, Guardian: r.guardianName, Phone: r.phone, Email: r.email, Status: r.status, 'Applied on': r.appliedOn })))

  return (
    <>
      <PageHeader title="Admissions" description="Track enquiries and applications from first contact to enrolment."
        actions={<><ExportButton onClick={exportCsv} /><Button onClick={() => setFormOpen(true)}><Plus className="size-4" /> New admission</Button></>} />
      <section aria-label="Admission summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="New" value={String(counts.New)} icon={FileText} />
        <StatCard label="Under review" value={String(counts['Under Review'])} icon={ClipboardCheck} />
        <StatCard label="Approved" value={String(counts.Approved)} icon={CheckCircle2} hint="ready to enrol" />
        <StatCard label="Enrolled" value={String(counts.Enrolled)} icon={UserCheck} />
      </section>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'Application', label: 'Applications' }, { value: 'Enquiry', label: 'Enquiries' }, { value: 'Reports', label: 'Reports' }]} />
      {tab === 'Reports' ? (
        <Card tone="accent" className="p-5">
          <h2 className="font-bold">Admission report</h2>
          <p className="text-xs text-muted">Applications and enquiries by class, plus outcomes.</p>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold">By class applied</h3>
              <ul className="space-y-2">{byClass.map(([name, n]) => (
                <li key={name} className="flex items-center gap-3 text-sm"><span className="w-24 shrink-0">{name}</span><span className="h-2 rounded-full bg-royal-bright" style={{ width: `${(n / byClass[0][1]) * 100}%`, minWidth: 8 }} /><span className="font-semibold">{n}</span></li>
              ))}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">By status</h3>
              <ul className="space-y-2">{statuses.map((s) => <li key={s} className="flex items-center justify-between text-sm"><StatusBadge tone={tone[s]}>{s}</StatusBadge><span className="font-semibold">{counts[s]}</span></li>)}</ul>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <Toolbar>
            <SearchInput value={q} onChange={setQ} placeholder="Search applicant or guardian" />
            <FilterDropdown label="Status" value={status} onChange={setStatus} options={statuses.map((s) => ({ value: s, label: s }))} />
          </Toolbar>
          <DataTable caption={`${tab} list`} rows={rows} columns={columns} onRowClick={(r) => setDetailId(r.id)} emptyTitle={`No ${tab.toLowerCase()}s found`} emptyDescription="Clear the filters or record a new one."
            emptyAction={<Button onClick={() => setFormOpen(true)}>New admission</Button>} />
        </Card>
      )}

      <AdmissionFormModal open={formOpen} onClose={() => setFormOpen(false)} onSave={save} defaultKind={tab === 'Enquiry' ? 'Enquiry' : 'Application'} />
      <Modal open={!!detail} onClose={() => setDetailId(null)} size="md" title={detail?.applicantName ?? ''} description={detail ? `${detail.kind} · ${detail.classApplied}` : undefined}
        footer={detail && (
          <>
            <Button variant="ghost" onClick={() => setDeleteId(detail.id)}>Delete</Button>
            {detail.status === 'New' && <Button variant="secondary" onClick={() => setStatusOf(detail, 'Under Review')}>Start review</Button>}
            {(detail.status === 'New' || detail.status === 'Under Review') && <>
              <Button variant="secondary" onClick={() => setStatusOf(detail, 'Rejected')}><XCircle className="size-4" /> Reject</Button>
              <Button onClick={() => setStatusOf(detail, 'Approved')}><CheckCircle2 className="size-4" /> Approve</Button>
            </>}
            {detail.status === 'Approved' && <Button onClick={() => enroll(detail)}><UserCheck className="size-4" /> Enroll as student</Button>}
          </>
        )}>
        {detail && (
          <div className="space-y-4 text-sm">
            <StatusBadge tone={tone[detail.status]}>{detail.status}</StatusBadge>
            <dl className="grid gap-3 sm:grid-cols-2">
              {[['Gender', detail.gender], ['Date of birth', fmt(detail.dob)], ['Guardian', detail.guardianName], ['Phone', detail.phone], ['Email', detail.email], ['Applied on', fmt(detail.appliedOn)]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            {detail.notes && <p className="rounded-xl bg-ice p-3">{detail.notes}</p>}
            <div><p className="mb-1 text-xs text-muted">Documents</p>{detail.documents.length ? detail.documents.map((d) => <p key={d.name} className="flex items-center gap-2"><FileText className="size-4 text-royal-ink" />{d.name}</p>) : <p className="text-muted">No documents attached.</p>}</div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleteId} title="Delete this record?" message="The admission record is removed from this browser’s demo data." onCancel={() => setDeleteId(null)}
        onConfirm={() => { remove.mutate([deleteId!], { onSuccess: () => toast.success('Admission record deleted') }); setDeleteId(null); setDetailId(null) }} />
    </>
  )
}
