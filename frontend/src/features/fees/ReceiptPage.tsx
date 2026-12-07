import { Link, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Printer, UserX } from 'lucide-react'
import { Breadcrumbs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { formatINR } from '@/lib/utils'
import { SchoolLetterhead } from '@/components/common/SchoolLetterhead'
import { useClassLookup, useLearner, useParents, useStudents } from '@/hooks/useSchoolData'
import { useAuth } from '@/features/auth/AuthContext'
import { useFeeBook } from './useFeeBook'

export function ReceiptPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { payments } = useFeeBook()
  const { records: students } = useStudents()
  const { records: parents } = useParents()
  const { sectionLabel } = useClassLookup()
  const { isLearner, student: learner } = useLearner()
  const p = payments.find((x) => x.id === id)
  const s = students.find((x) => x.id === p?.studentId)
  const allowed = !isLearner || learner?.id === p?.studentId
  if (!p || !s || !allowed) return <Card><EmptyState icon={UserX} title="Receipt not available" description="The receipt may have been deleted." action={<Link to="/fees"><Button>Back to fees</Button></Link>} /></Card>
  const guardian = parents.find((x) => s.parentIds.includes(x.id))
  const lines: [string, number][] = [['Fee payment', p.amount], ...(p.lateFee ? [['Late fee', p.lateFee] as [string, number]] : [])]
  return (
    <>
      <div className="print:hidden"><Breadcrumbs items={[{ label: 'Fees', to: '/fees' }, { label: p.receiptNo }]} /></div>
      <div className="flex justify-end print:hidden"><Button onClick={() => window.print()}><Printer className="size-4" /> Print receipt</Button></div>
      <Card className="mx-auto w-full max-w-2xl p-6 sm:p-8 print:max-w-none print:border-0 print:shadow-none">
        <div className="border-b border-line pb-5"><SchoolLetterhead subtitle="Fee receipt · simulated demo document, not a valid proof of payment" subtitleClass="text-sm font-semibold text-muted" /></div>
        <dl className="grid gap-3 py-5 text-sm sm:grid-cols-2">
          {[['Receipt no.', p.receiptNo], ['Date', format(parseISO(p.date), 'dd MMM yyyy')], ['Student', s.name], ['Admission no.', s.admissionNo], ['Class', sectionLabel(s.classId, s.sectionId)], ['Parent or guardian', guardian?.name ?? '—'], ['Payment mode', p.mode], ['Received by', user?.name ?? 'Accounts']].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
        </dl>
        <table className="w-full text-sm"><caption className="sr-only">Receipt lines</caption><tbody className="divide-y divide-line border-y border-line">{lines.map(([k, v]) => <tr key={k}><td className="py-2.5">{k}</td><td className="py-2.5 text-right">{formatINR(v)}</td></tr>)}{p.lateFeeWaived > 0 && <tr><td className="py-2.5 text-muted">Late fee waived</td><td className="py-2.5 text-right text-muted">{formatINR(p.lateFeeWaived)}</td></tr>}</tbody>
          <tfoot><tr className="font-bold"><td className="py-3">Total received</td><td className="py-3 text-right text-lg text-royal-deep">{formatINR(p.amount + p.lateFee)}</td></tr></tfoot></table>
        {p.note && <p className="mt-3 text-sm text-muted">Note: {p.note}</p>}
      </Card>
    </>
  )
}
