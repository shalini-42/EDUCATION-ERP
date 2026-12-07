import { useEffect, useState } from 'react'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { FormField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { formatINR } from '@/lib/utils'
import { useFeeAccounts, useFeeCategories } from '@/hooks/useSchoolData'
import type { FeeRow } from './useFeeBook'

/** Student fee assignment: concession (percent), discount (flat) and optional categories such as transport. */
export function AdjustModal({ row, onClose }: { row: FeeRow | null; onClose: () => void }) {
  const toast = useToast()
  const { upsert } = useFeeAccounts()
  const { records: categories } = useFeeCategories()
  const [f, setF] = useState({ percent: '0', pReason: '', discount: '0', dReason: '', extras: [] as string[] })
  const [error, setError] = useState('')
  useEffect(() => { if (row) { const a = row.account; setF({ percent: String(a?.concessionPercent ?? 0), pReason: a?.concessionReason ?? '', discount: String(a?.discountAmount ?? 0), dReason: a?.discountReason ?? '', extras: a?.extraCategoryIds ?? [] }); setError('') } }, [row])
  const save = () => {
    if (!row) return
    const percent = Number(f.percent), discount = Number(f.discount)
    if (!/^\d+$/.test(f.percent) || percent > 100) return setError('Concession must be a whole percentage from 0 to 100.')
    if (!/^\d+$/.test(f.discount) || discount > row.summary.base) return setError('Discount must be a whole rupee amount not above the total fee.')
    if ((percent > 0 && !f.pReason.trim()) || (discount > 0 && !f.dReason.trim())) return setError('Give a reason for each concession or discount.')
    upsert.mutate([{ id: `fa_${row.student.id}`, studentId: row.student.id, concessionPercent: percent, concessionReason: f.pReason.trim(), discountAmount: discount, discountReason: f.dReason.trim(), extraCategoryIds: f.extras }], { onSuccess: () => toast.success('Fee assignment updated') })
    onClose()
  }
  return (
    <Modal open={!!row} onClose={onClose} size="md" title="Discounts, concessions and add-ons" description={row?.student.name} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-muted">Fee before adjustments: <b className="text-ink">{row && formatINR(row.summary.base)}</b></p>
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Concession (%)" inputMode="numeric" value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} /><FormField label="Concession reason" value={f.pReason} onChange={(e) => setF({ ...f, pReason: e.target.value })} /></div>
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Flat discount (₹)" inputMode="numeric" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /><FormField label="Discount reason" value={f.dReason} onChange={(e) => setF({ ...f, dReason: e.target.value })} /></div>
        <fieldset><legend className="mb-2 text-sm font-semibold">Optional fees</legend>
          {categories.filter((c) => c.optional).map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-royal" checked={f.extras.includes(c.id)} onChange={() => setF({ ...f, extras: f.extras.includes(c.id) ? f.extras.filter((x) => x !== c.id) : [...f.extras, c.id] })} />{c.name} ({formatINR(c.defaultAmount)})</label>)}
        </fieldset>
        {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
      </div>
    </Modal>
  )
}
