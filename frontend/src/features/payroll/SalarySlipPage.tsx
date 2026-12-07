import { Link, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Printer, UserX } from 'lucide-react'
import { Breadcrumbs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { formatINR } from '@/lib/utils'
import { SchoolLetterhead } from '@/components/common/SchoolLetterhead'
import { usePayroll, useSalary, useStaff } from '@/hooks/useSchoolData'

export function SalarySlipPage() {
  const { id } = useParams()
  const { records: entries } = usePayroll()
  const { records: staff } = useStaff()
  const { records: salaries } = useSalary()
  const e = entries.find((x) => x.id === id)
  const s = staff.find((x) => x.id === e?.staffId)
  const sal = salaries.find((x) => x.staffId === e?.staffId)
  if (!e || !s) return <Card><EmptyState icon={UserX} title="Salary slip not found" description="Process payroll for that month first." action={<Link to="/payroll"><Button>Back to payroll</Button></Link>} /></Card>
  const hra = sal ? Math.round((e.basic * sal.hraPct) / 100) : 0
  const earn: [string, number][] = [['Basic salary', e.basic], ['House rent allowance', hra], ['Dearness allowance', sal?.da ?? 0], ['Transport allowance', sal?.transport ?? 0], ['Other allowance', sal?.otherAllowance ?? 0]]
  const ded: [string, number][] = [['Provident fund', e.pf], ['Professional tax', e.professionalTax], ['TDS', e.tds], [`Loss of pay (${e.unpaidDays} day${e.unpaidDays === 1 ? '' : 's'})`, e.lopDeduction]]
  return (
    <>
      <div className="print:hidden"><Breadcrumbs items={[{ label: 'Payroll', to: '/payroll' }, { label: `${s.name}, ${format(parseISO(`${e.month}-01`), 'MMM yyyy')}` }]} /></div>
      <div className="flex justify-end print:hidden"><Button onClick={() => window.print()}><Printer className="size-4" /> Print slip</Button></div>
      <Card className="mx-auto w-full max-w-3xl p-6 sm:p-8 print:max-w-none print:border-0 print:shadow-none">
        <div className="border-b border-line pb-5"><SchoolLetterhead subtitle={`Salary slip for ${format(parseISO(`${e.month}-01`), 'MMMM yyyy')} · simulated demo document`} /></div>
        <dl className="grid gap-3 py-5 text-sm sm:grid-cols-4">{[['Name', s.name], ['Employee no.', s.empNo], ['Designation', s.designation], ['Department', s.department]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        <div className="grid gap-6 sm:grid-cols-2">
          {[['Earnings', earn, e.gross, 'Gross earnings'], ['Deductions', ded, e.totalDeductions, 'Total deductions']].map(([title, items, total, totalLabel]) => (
            <table key={title as string} className="w-full text-sm"><caption className="mb-2 text-left font-bold">{title as string}</caption>
              <tbody className="divide-y divide-line">{(items as [string, number][]).map(([k, v]) => <tr key={k}><td className="py-2">{k}</td><td className="py-2 text-right">{formatINR(v)}</td></tr>)}</tbody>
              <tfoot><tr className="border-t-2 border-line font-bold"><td className="py-2.5">{totalLabel as string}</td><td className="py-2.5 text-right">{formatINR(total as number)}</td></tr></tfoot></table>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between rounded-xl bg-sky-soft px-5 py-4"><span className="font-bold text-royal-deep">Net pay</span><span className="text-xl font-extrabold text-royal-deep">{formatINR(e.net)}</span></div>
      </Card>
    </>
  )
}
