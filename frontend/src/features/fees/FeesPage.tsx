import { FeesSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Banknote, Hourglass, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Tabs } from '@/components/common/Controls'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { formatINR } from '@/lib/utils'
import { useLearner } from '@/hooks/useSchoolData'
import { CollectionTab } from './CollectionTab'
import { PaymentsTab, PendingTab } from './PaymentsPendingTabs'
import { ReportsTab } from './ReportsTab'
import { StructuresTab } from './StructuresTab'
import { useFeeBook } from './useFeeBook'

function MyFees() {
  const navigate = useNavigate()
  const { student } = useLearner()
  const { rows } = useFeeBook()
  const row = rows.find((r) => r.student.id === student?.id)
  if (!student || !row) return null
  const s = row.summary
  return (
    <>
      <PageHeader title="Fees" description={`${student.name}. Fee details and payment history.`} />
      <section className="grid gap-4 sm:grid-cols-3"><StatCard label="Total payable" value={formatINR(s.net)} icon={Wallet} /><StatCard label="Paid" value={formatINR(s.paid)} icon={Banknote} /><StatCard label="Pending" value={formatINR(s.pending)} icon={Hourglass} hint={s.lateOutstanding ? `plus late fee ${formatINR(s.lateOutstanding)}` : undefined} /></section>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card tone="accent" className="p-5"><h2 className="font-bold">Installments</h2>
          <ul className="mt-3 divide-y divide-line">{s.installments.map((i) => <li key={i.n} className="flex items-center justify-between py-3 text-sm"><div><p className="font-semibold">Installment {i.n}</p><p className="text-xs text-muted">Due {format(parseISO(i.due), 'dd MMM yyyy')}</p></div><div className="text-right"><p className="font-semibold">{formatINR(i.amount)}</p><StatusBadge tone={i.paid >= i.amount ? 'success' : i.overdue ? 'danger' : 'neutral'}>{i.paid >= i.amount ? 'Paid' : i.overdue ? 'Overdue' : 'Upcoming'}</StatusBadge></div></li>)}</ul>
          <p className="mt-3 text-xs text-muted">Pay at the school fee counter. Online payment is not available in this demo.</p></Card>
        <Card tone="accent" className="p-5"><h2 className="font-bold">Payment history</h2>
          <ul className="mt-3 divide-y divide-line">{row.payments.map((p) => <li key={p.id}><button type="button" onClick={() => navigate(`/fees/receipt/${p.id}`)} className="flex w-full items-center justify-between py-3 text-left text-sm hover:text-royal-ink"><span><b>{p.receiptNo}</b><span className="block text-xs text-muted">{format(parseISO(p.date), 'dd MMM yyyy')} · {p.mode}</span></span><span className="font-semibold">{formatINR(p.amount + p.lateFee)}</span></button></li>)}{row.payments.length === 0 && <li className="py-3 text-sm text-muted">No payments recorded yet.</li>}</ul></Card>
      </div>
    </>
  )
}

export function FeesPage() {
  const { isLearner } = useLearner()
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') ?? 'collection')
  useEffect(() => { setTab(params.get('tab') ?? 'collection') }, [params])
  if (isLearner) return <MyFees />
  return (
    <>
      <PageHeader title="Fees" description="Collect fees, issue receipts and track pending balances. Payments are simulated and no money is processed." />
      <FeesSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'collection', label: 'Collection' }, { value: 'payments', label: 'Payments and receipts' }, { value: 'pending', label: 'Pending fees' }, { value: 'structures', label: 'Categories and structures' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'collection' && <CollectionTab />}
      {tab === 'payments' && <PaymentsTab />}
      {tab === 'pending' && <PendingTab />}
      {tab === 'structures' && <StructuresTab />}
      {tab === 'reports' && <ReportsTab />}
    </>
  )
}
