import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Building2, Pencil } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Breadcrumbs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { daysLeft, mrrOf, overLimit, planOf, statusTone } from '@/lib/platform'
import { formatINR } from '@/lib/utils'
import { useInstitutions, usePlans } from '@/hooks/useSchoolData'
import { fmtDate, InstitutionFormModal } from './InstitutionsPage'

export function InstitutionDetailPage() {
  const { id } = useParams()
  const toast = useToast()
  const { records, update, isLoading } = useInstitutions()
  const { records: plans } = usePlans()
  const [open, setOpen] = useState(false)
  const i = records.find((x) => x.id === id)
  if (isLoading) return <p role="status" className="p-6 text-sm text-muted">Loading institution…</p>
  if (!i) return <Card><EmptyState icon={Building2} title="Institution not found" description="It may have been deleted." action={<Link to="/institutions"><Button>Back to institutions</Button></Link>} /></Card>
  const plan = planOf(i, plans); const left = daysLeft(i)
  return (
    <>
      <Breadcrumbs items={[{ label: 'Institutions', to: '/institutions' }, { label: i.name }]} />
      <PageHeader title={i.name} description={`${i.code} · ${i.city}, ${i.state}`} actions={<Button onClick={() => setOpen(true)}><Pencil className="size-4" /> Edit</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card tone="accent" className="p-5"><h2 className="font-bold">Profile</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">{[['Board', i.board], ['Principal', i.principal], ['Email', i.email], ['Phone', i.phone], ['Students', i.students.toLocaleString('en-IN')], ['Staff', String(i.staff)], ['Onboarded', fmtDate(i.createdOn)]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="break-all font-semibold">{v}</dd></div>)}</dl></Card>
        <Card tone="accent" className="p-5"><div className="flex items-center justify-between"><h2 className="font-bold">Subscription</h2><StatusBadge tone={statusTone[i.status]}>{i.status}</StatusBadge></div>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">{[['Plan', plan?.name ?? 'Removed plan'], ['Price', plan ? `${formatINR(plan.pricePerMonth)} per month` : '—'], ['Starts', fmtDate(i.subscriptionStart)], ['Ends', fmtDate(i.subscriptionEnd)], ['Time left', left < 0 ? `Expired ${-left} days ago` : `${left} days`], ['Counted in MRR', formatINR(mrrOf(i, plans))]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          {overLimit(i, plans) && <p role="alert" className="mt-3 rounded-xl bg-warning/15 px-3 py-2 text-sm font-medium text-warning-ink">Students exceed the plan limit of {plan?.studentLimit.toLocaleString('en-IN')}.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {i.status === 'Suspended' ? <Button onClick={() => update.mutate({ id: i.id, patch: { status: 'Active' } }, { onSuccess: () => toast.success('Institution reactivated') })}>Reactivate</Button> : <Button variant="secondary" onClick={() => update.mutate({ id: i.id, patch: { status: 'Suspended' } }, { onSuccess: () => toast.success('Institution suspended') })}>Suspend</Button>}
          </div></Card>
      </div>
      <InstitutionFormModal open={open} onClose={() => setOpen(false)} institution={i} onSave={(v) => { update.mutate({ id: i.id, patch: v }, { onSuccess: () => toast.success('Institution updated') }); setOpen(false) }} />
    </>
  )
}
