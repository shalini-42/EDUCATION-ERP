import { PlansSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { addMonths, format, parseISO } from 'date-fns'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { FilterDropdown, SearchInput, Tabs, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { daysLeft, mrrOf, overLimit, planOf, statusTone } from '@/lib/platform'
import { formatINR } from '@/lib/utils'
import { useInstitutions, usePlans } from '@/hooks/useSchoolData'
import type { Institution, Plan } from '@/types/school'
import { fmtDate } from './InstitutionsPage'

function PlansTab() {
  const toast = useToast()
  const { records, create, update, remove } = usePlans()
  const { records: institutions } = useInstitutions()
  const [editing, setEditing] = useState<Plan | 'new' | null>(null)
  const [f, setF] = useState({ name: '', price: '', limit: '', trial: '0', features: '', active: true })
  const [error, setError] = useState('')
  const [del, setDel] = useState<Plan | null>(null)
  useEffect(() => { if (editing) { const p = editing === 'new' ? null : editing; setF({ name: p?.name ?? '', price: String(p?.pricePerMonth ?? ''), limit: String(p?.studentLimit ?? ''), trial: String(p?.trialDays ?? 0), features: (p?.features ?? []).join('\n'), active: p?.active ?? true }); setError('') } }, [editing])
  const save = () => {
    if (f.name.trim().length < 3) return setError('Enter a plan name.')
    if (records.some((p) => p.name.toLowerCase() === f.name.trim().toLowerCase() && (editing === 'new' || p.id !== (editing as Plan).id))) return setError('A plan with this name already exists.')
    if (![f.price, f.limit, f.trial].every((v) => /^\d+$/.test(v)) || Number(f.limit) < 1) return setError('Price, student limit and trial days must be whole numbers, and the limit at least 1.')
    const features = f.features.split('\n').map((x) => x.trim()).filter(Boolean)
    if (!features.length) return setError('List at least one feature.')
    const data = { name: f.name.trim(), pricePerMonth: Number(f.price), studentLimit: Number(f.limit), trialDays: Number(f.trial), features, active: f.active }
    if (editing === 'new') create.mutate(data, { onSuccess: () => toast.success('Plan added') }); else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('Plan updated') })
    setEditing(null)
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add plan</Button></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {records.map((p) => { const n = institutions.filter((i) => i.planId === p.id).length
          return (
            <Card key={p.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between"><h2 className="font-bold text-royal-deep">{p.name}</h2>{!p.active && <StatusBadge tone="warning">Retired</StatusBadge>}</div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{p.pricePerMonth === 0 ? 'Free' : formatINR(p.pricePerMonth)}<span className="text-sm font-medium text-muted">{p.pricePerMonth ? ' / month' : p.trialDays ? ` / ${p.trialDays} days` : ''}</span></p>
              <ul className="mt-3 flex-1 space-y-1.5 text-sm">{p.features.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success-ink" />{x}</li>)}</ul>
              <p className="mt-4 text-xs text-muted">{n} institution{n === 1 ? '' : 's'} on this plan</p>
              <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEditing(p)}><Pencil className="size-4" /> Edit</Button><Button size="sm" variant="ghost" aria-label={`Delete ${p.name}`} onClick={() => n > 0 ? toast.error('Institutions are on this plan. Move them first, or retire the plan instead.') : setDel(p)}><Trash2 className="size-4 text-danger-ink" /></Button></div>
            </Card>
          ) })}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title={editing === 'new' ? 'Add plan' : 'Edit plan'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save plan</Button></>}>
        <div className="space-y-4">
          <FormField label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-3"><FormField label="Price per month (₹)" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /><FormField label="Student limit" inputMode="numeric" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })} /><FormField label="Trial days" inputMode="numeric" value={f.trial} onChange={(e) => setF({ ...f, trial: e.target.value })} /></div>
          <TextareaField label="Features (one per line)" rows={4} value={f.features} onChange={(e) => setF({ ...f, features: e.target.value })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-royal" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Available for new institutions</label>
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete plan?" message={`${del?.name} is removed from this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Plan deleted') }); setDel(null) }} />
    </div>
  )
}

function SubscriptionsTab() {
  const toast = useToast()
  const { records, update } = useInstitutions()
  const { records: plans } = usePlans()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [change, setChange] = useState<Institution | null>(null)
  const [newPlan, setNewPlan] = useState('')
  const [error, setError] = useState('')
  const rows = useMemo(() => records.filter((i) => (!status || i.status === status) && (!q || i.name.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.subscriptionEnd.localeCompare(b.subscriptionEnd)), [records, q, status])
  const renew = (i: Institution) => {
    const base = daysLeft(i) > 0 ? parseISO(i.subscriptionEnd) : new Date()
    update.mutate({ id: i.id, patch: { subscriptionEnd: format(addMonths(base, 12), 'yyyy-MM-dd'), status: i.status === 'Suspended' ? 'Suspended' : 'Active' } }, { onSuccess: () => toast.success(`${i.name} renewed for 12 months (simulated, no payment taken)`) })
  }
  const applyChange = () => {
    if (!change) return
    const plan = plans.find((p) => p.id === newPlan)
    if (!plan) return setError('Choose a plan.')
    if (change.students > plan.studentLimit) return setError(`${change.name} has ${change.students.toLocaleString('en-IN')} students, above the ${plan.name} limit of ${plan.studentLimit.toLocaleString('en-IN')}.`)
    update.mutate({ id: change.id, patch: { planId: plan.id, status: change.status === 'Trial' && plan.pricePerMonth > 0 ? 'Active' : change.status } }, { onSuccess: () => toast.success(`Plan changed to ${plan.name}`) }); setChange(null)
  }
  const columns: Column<Institution>[] = [
    { key: 'n', header: 'Institution', sortValue: (i) => i.name, render: (i) => <div><p className="font-semibold">{i.name}</p><p className="text-xs text-muted">{i.city}</p></div> },
    { key: 'p', header: 'Plan', render: (i) => <div>{planOf(i, plans)?.name ?? 'Removed plan'}{overLimit(i, plans) && <StatusBadge tone="warning" className="ml-2">Over limit</StatusBadge>}</div> },
    { key: 'st', header: 'Status', sortValue: (i) => i.status, render: (i) => <StatusBadge tone={statusTone[i.status]}>{i.status}</StatusBadge> },
    { key: 'e', header: 'Ends', sortValue: (i) => i.subscriptionEnd, render: (i) => { const d = daysLeft(i); return <div><p>{fmtDate(i.subscriptionEnd)}</p><p className={`text-xs ${d < 0 ? 'text-danger-ink' : d <= 30 ? 'text-warning-ink' : 'text-muted'}`}>{d < 0 ? `Expired ${-d} days ago` : `${d} days left`}</p></div> } },
    { key: 'm', header: 'MRR', sortValue: (i) => mrrOf(i, plans), render: (i) => formatINR(mrrOf(i, plans)) },
    { key: 'a', header: '', className: 'text-right', render: (i) => <div className="flex justify-end gap-1"><Button size="sm" variant="secondary" onClick={() => { setChange(i); setNewPlan(i.planId); setError('') }}>Change plan</Button><Button size="sm" onClick={() => renew(i)}>Renew</Button></div> },
  ]
  return (
    <Card>
      <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search institution" /><FilterDropdown label="Status" value={status} onChange={setStatus} options={['Active', 'Trial', 'Suspended', 'Expired'].map((s) => ({ value: s, label: s }))} /><p className="ml-auto text-xs text-muted">Renewals and plan changes are simulated. No billing system is connected.</p></Toolbar>
      <DataTable caption="Subscriptions" rows={rows} columns={columns} pageSize={10} emptyTitle="No subscriptions match" />
      <Modal open={!!change} onClose={() => setChange(null)} size="sm" title="Change plan" description={change?.name} footer={<><Button variant="secondary" onClick={() => setChange(null)}>Cancel</Button><Button onClick={applyChange}>Change plan</Button></>}>
        <SelectField label="New plan" value={newPlan} onChange={(e) => setNewPlan(e.target.value)} options={plans.filter((p) => p.active || p.id === change?.planId).map((p) => ({ value: p.id, label: `${p.name} (${p.pricePerMonth ? formatINR(p.pricePerMonth) + '/month' : 'free'})` }))} />
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{error}</p>}
      </Modal>
    </Card>
  )
}

export function PlansPage() {
  const [tab, setTab] = useState('plans')
  return (
    <>
      <PageHeader title="Plans and subscriptions" description="Define plans, then manage each institution’s subscription." />
      <PlansSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'plans', label: 'Subscription plans' }, { value: 'subscriptions', label: 'Subscription management' }]} />
      {tab === 'plans' ? <PlansTab /> : <SubscriptionsTab />}
    </>
  )
}
