import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FileText, Pencil, UserX } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar, Breadcrumbs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { useLeave, useStaff } from '@/hooks/useSchoolData'
import { StaffFormModal, staffTone } from './StaffPage'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }

export function StaffProfilePage() {
  const { id } = useParams()
  const toast = useToast()
  const { records, update, isLoading } = useStaff()
  const { records: leave } = useLeave()
  const [open, setOpen] = useState(false)
  const s = records.find((x) => x.id === id)
  if (isLoading) return <p role="status" className="p-6 text-sm text-muted">Loading staff member…</p>
  if (!s) return <Card><EmptyState icon={UserX} title="Staff member not found" description="This record may have been deleted." action={<Link to="/staff"><Button>Back to staff</Button></Link>} /></Card>
  const mine = leave.filter((l) => l.staffId === s.id)
  return (
    <>
      <Breadcrumbs items={[{ label: 'Staff', to: '/staff' }, { label: s.name }]} />
      <PageHeader title={s.name} description={`${s.designation} · ${s.department}`} actions={<Button onClick={() => setOpen(true)}><Pencil className="size-4" /> Edit</Button>} />
      <Card tone="accent" className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <Avatar name={s.name} src={s.photo} size="lg" />
        <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-4">
          {[['Employee no.', s.empNo], ['Joined', fmt(s.joiningDate)], ['Phone', s.phone], ['Email', s.email]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="break-all font-semibold">{v}</dd></div>)}
        </dl>
        <StatusBadge tone={staffTone[s.status]}>{s.status}</StatusBadge>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card tone="accent" className="p-5"><h2 className="font-bold">Address</h2><p className="mt-2 text-sm">{s.address}</p>
          <h2 className="mt-5 font-bold">Documents</h2>
          {s.documents.length ? <ul className="mt-2 space-y-2">{s.documents.map((d, i) => <li key={i} className="flex items-center gap-2 rounded-lg bg-ice px-3 py-2 text-sm"><FileText className="size-4 text-royal-ink" />{d.name}</li>)}</ul> : <p className="mt-2 text-sm text-muted">No documents recorded.</p>}
        </Card>
        <Card tone="accent" className="p-5"><h2 className="font-bold">Leave history</h2>
          <ul className="mt-3 divide-y divide-line">{mine.map((l) => <li key={l.id} className="flex items-center justify-between py-2.5 text-sm"><span>{l.type} · {l.days} day{l.days > 1 ? 's' : ''} from {fmt(l.from)}</span><StatusBadge tone={l.status === 'Approved' ? 'success' : l.status === 'Rejected' ? 'danger' : 'warning'}>{l.status}</StatusBadge></li>)}{mine.length === 0 && <li className="py-3 text-sm text-muted">No leave requests.</li>}</ul>
        </Card>
      </div>
      <StaffFormModal open={open} onClose={() => setOpen(false)} staff={s} onSave={(v) => { update.mutate({ id: s.id, patch: v }, { onSuccess: () => toast.success('Staff member updated') }); setOpen(false) }} />
    </>
  )
}
