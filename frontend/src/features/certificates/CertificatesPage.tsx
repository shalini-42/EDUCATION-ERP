import { CertificatesSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Award, Eye, FileX, Plus, Printer, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Breadcrumbs, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { buildCertificate, certificatePrefix, conducts } from '@/lib/certificates'
import { useAuth } from '@/features/auth/AuthContext'
import { useCertificates, useClassLookup, useParents, useStudents } from '@/hooks/useSchoolData'
import type { CertificateRecord, CertificateType } from '@/types/school'
import { CertificateSheet } from './CertificateSheet'

const types: CertificateType[] = ['Bonafide', 'Study', 'Transfer', 'Character', 'Custom']
const todayIso = () => format(new Date(), 'yyyy-MM-dd')

export function CertificatesPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const { records, create, remove } = useCertificates()
  const { records: students, update: updateStudent } = useStudents()
  const { records: parents } = useParents()
  const { sectionLabel } = useClassLookup()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ type: 'Bonafide' as CertificateType, studentId: '', purpose: '', conduct: 'Good', customTitle: '', customBody: '', markTransferred: true })
  const [error, setError] = useState('')
  const [del, setDel] = useState<CertificateRecord | null>(null)
  useEffect(() => { if (open) { setF({ type: 'Bonafide', studentId: '', purpose: '', conduct: 'Good', customTitle: '', customBody: '', markTransferred: true }); setError('') } }, [open])

  const studentOf = (id: string) => students.find((s) => s.id === id)
  const rows = useMemo(() => records.filter((r) => (!type || r.type === type) && (!q || `${r.certNo} ${studentOf(r.studentId)?.name ?? ''}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.issuedOn.localeCompare(a.issuedOn) || b.certNo.localeCompare(a.certNo)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [records, students, q, type])
  const chosen = studentOf(f.studentId)
  const preview = chosen ? buildCertificate({ ...f, issuedOn: todayIso() }, chosen, parents.filter((p) => chosen.parentIds.includes(p.id)), sectionLabel(chosen.classId, chosen.sectionId)) : null

  const issue = () => {
    if (!chosen) return setError('Choose a student.')
    if (f.type === 'Custom' && (f.customTitle.trim().length < 3 || f.customBody.trim().length < 10)) return setError('A custom certificate needs a title and some text.')
    if (f.type === 'Transfer' && f.purpose.trim().length < 3) return setError('Give the reason for leaving.')
    const count = records.filter((r) => r.type === f.type).length + 1
    const certNo = `${certificatePrefix[f.type]}/2026/${String(count).padStart(3, '0')}`
    create.mutate({ certNo, type: f.type, studentId: chosen.id, issuedOn: todayIso(), purpose: f.purpose.trim(), conduct: f.conduct, customTitle: f.customTitle.trim(), customBody: f.customBody.trim(), issuedBy: user?.name ?? 'Administrator' }, {
      onSuccess: (rec) => {
        if (f.type === 'Transfer' && f.markTransferred) updateStudent.mutate({ id: chosen.id, patch: { status: 'Transferred' } })
        toast.success(`${f.type} certificate ${certNo} issued`); navigate(`/certificates/${rec.id}`)
      },
    })
    setOpen(false)
  }
  const columns: Column<CertificateRecord>[] = [
    { key: 'n', header: 'Certificate', sortValue: (r) => r.certNo, render: (r) => <div><p className="font-semibold text-royal-ink">{r.certNo}</p><StatusBadge>{r.type}</StatusBadge></div> },
    { key: 's', header: 'Student', sortValue: (r) => studentOf(r.studentId)?.name ?? '', render: (r) => { const s = studentOf(r.studentId); return <div><p className="font-semibold">{s?.name ?? 'Former student'}</p>{s && <p className="text-xs text-muted">{sectionLabel(s.classId, s.sectionId)}</p>}</div> } },
    { key: 'd', header: 'Issued', sortValue: (r) => r.issuedOn, render: (r) => format(parseISO(r.issuedOn), 'dd MMM yyyy') },
    { key: 'p', header: 'Purpose', render: (r) => r.purpose || '—' },
    { key: 'a', header: '', className: 'w-24 text-right', render: (r) => <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><Button size="icon" variant="ghost" aria-label={`View ${r.certNo}`} onClick={() => navigate(`/certificates/${r.id}`)}><Eye className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${r.certNo}`} onClick={() => setDel(r)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <>
      <PageHeader title="Certificates" description="Generate bonafide, study, transfer, character and custom certificates, with a history." actions={<Button onClick={() => setOpen(true)}><Plus className="size-4" /> Generate certificate</Button>} />
      <CertificatesSummary />
      <Card>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search number or student" /><FilterDropdown label="Type" value={type} onChange={setType} options={types.map((t) => ({ value: t, label: t }))} /></Toolbar>
        <DataTable caption="Certificate history" rows={rows} columns={columns} onRowClick={(r) => navigate(`/certificates/${r.id}`)} emptyTitle="No certificates issued" emptyAction={<Button onClick={() => setOpen(true)}>Generate certificate</Button>} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} size="lg" title="Generate certificate" description="The preview updates as you fill in the details." footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={issue}><Award className="size-4" /> Issue certificate</Button></>}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <SelectField label="Certificate type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as CertificateType })} options={types.map((t) => ({ value: t, label: t }))} />
            <SelectField label="Student" placeholder="Choose" value={f.studentId} onChange={(e) => setF({ ...f, studentId: e.target.value })} options={students.map((s) => ({ value: s.id, label: `${s.name} (${sectionLabel(s.classId, s.sectionId)})` }))} />
            {f.type !== 'Custom' && <FormField label={f.type === 'Transfer' ? 'Reason for leaving' : 'Purpose (optional)'} value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} />}
            {['Study', 'Transfer', 'Character'].includes(f.type) && <SelectField label="Conduct" value={f.conduct} onChange={(e) => setF({ ...f, conduct: e.target.value })} options={conducts.map((c) => ({ value: c, label: c }))} />}
            {f.type === 'Custom' && <><FormField label="Title" value={f.customTitle} onChange={(e) => setF({ ...f, customTitle: e.target.value })} /><TextareaField label="Text" placeholder="Use {name}, {class}, {admissionNo} and {guardian}." rows={5} value={f.customBody} onChange={(e) => setF({ ...f, customBody: e.target.value })} /></>}
            {f.type === 'Transfer' && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={f.markTransferred} onChange={(e) => setF({ ...f, markTransferred: e.target.checked })} />Mark the student as Transferred when issued</label>}
            {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
          </div>
          <div aria-label="Certificate preview" className="rounded-xl border border-line bg-ice/60 p-4 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Preview</p>
            {preview ? <div className="space-y-2"><p className="text-center font-extrabold uppercase text-royal-deep">{preview.title}</p>{preview.paragraphs.map((p, i) => <p key={i} className="leading-6">{p}</p>)}{preview.details && <ul className="text-xs text-muted">{preview.details.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>}</div> : <p className="text-muted">Choose a student to see the certificate text.</p>}
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete certificate record?" message={`${del?.certNo} is removed from the history in this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Certificate record deleted') }); setDel(null) }} />
    </>
  )
}

export function CertificateViewPage() {
  const { id } = useParams()
  const { records } = useCertificates()
  const { records: students } = useStudents()
  const { records: parents } = useParents()
  const { sectionLabel } = useClassLookup()
  const rec = records.find((r) => r.id === id)
  const student = students.find((s) => s.id === rec?.studentId)
  if (!rec || !student) return <Card><EmptyState icon={FileX} title="Certificate not found" description="The record may have been deleted." action={<Link to="/certificates"><Button>Back to certificates</Button></Link>} /></Card>
  const text = buildCertificate(rec, student, parents.filter((p) => student.parentIds.includes(p.id)), sectionLabel(student.classId, student.sectionId))
  return (
    <>
      <div className="print:hidden"><Breadcrumbs items={[{ label: 'Certificates', to: '/certificates' }, { label: rec.certNo }]} /></div>
      <div className="flex justify-end print:hidden"><Button onClick={() => window.print()}><Printer className="size-4" /> Print certificate</Button></div>
      <CertificateSheet text={text} certNo={rec.certNo} issuedOn={rec.issuedOn} issuedBy={rec.issuedBy} />
    </>
  )
}
