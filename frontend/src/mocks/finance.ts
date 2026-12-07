import { seedClasses, seedStudents } from '@/mocks/school'
import { baseFee, INSTALLMENT_DUE, summarize } from '@/lib/fees'
import type { FeeAccount, FeeCategory, FeePayment, FeeSettings, FeeStructure, PayMode } from '@/types/school'

export const seedFeeCategories = (): FeeCategory[] => [
  { id: 'fc1', name: 'Tuition fee', frequency: 'Annual', optional: false, defaultAmount: 0 },
  { id: 'fc2', name: 'Development fee', frequency: 'Annual', optional: false, defaultAmount: 0 },
  { id: 'fc3', name: 'Examination fee', frequency: 'Annual', optional: false, defaultAmount: 0 },
  { id: 'fc4', name: 'Library and lab fee', frequency: 'Annual', optional: false, defaultAmount: 0 },
  { id: 'fc5', name: 'Sports and activities', frequency: 'Annual', optional: false, defaultAmount: 0 },
  { id: 'fc6', name: 'School transport', frequency: 'Annual', optional: true, defaultAmount: 12000 },
]

export const seedFeeStructures = (): FeeStructure[] =>
  seedClasses().map((c) => ({ id: `fst_${c.id}`, classId: c.id, items: [
    { categoryId: 'fc1', amount: 24000 + c.order * 1500 }, { categoryId: 'fc2', amount: 5000 }, { categoryId: 'fc3', amount: 1500 },
    { categoryId: 'fc4', amount: c.order >= 9 ? 3000 : 1500 }, { categoryId: 'fc5', amount: 1200 },
  ] }))

export const seedFeeAccounts = (): FeeAccount[] =>
  seedStudents().map((s, i) => ({ id: `fa_${s.id}`, studentId: s.id, concessionPercent: i % 9 === 4 ? 10 : 0, concessionReason: i % 9 === 4 ? 'Sibling concession' : '', discountAmount: i % 13 === 6 ? 2000 : 0, discountReason: i % 13 === 6 ? 'Merit scholarship' : '', extraCategoryIds: i % 4 === 0 ? ['fc6'] : [] }))

export const seedFeeSettings = (): FeeSettings[] => [{ id: 'fset1', lateFeePerDay: 10, graceDays: 5, lateFeeCap: 500 }]

export const seedFeePayments = (): FeePayment[] => {
  const structures = seedFeeStructures(); const accounts = seedFeeAccounts(); const cats = seedFeeCategories(); const settings = seedFeeSettings()[0]
  const modes: PayMode[] = ['Cash', 'UPI (simulated)', 'Cheque', 'Bank transfer', 'Card (simulated)']
  const out: FeePayment[] = []
  seedStudents().forEach((s, i) => {
    if (s.status === 'Transferred' || i % 10 === 3) return // some students have paid nothing
    const acc = accounts.find((a) => a.studentId === s.id)
    const net = summarize(baseFee(structures.find((x) => x.classId === s.classId), acc, cats), acc, [], settings).net
    const each = Math.floor(net / 3)
    const count = i % 10 === 0 ? 1 : i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1
    for (let k = 0; k < count; k++) {
      const amount = k === 2 ? net - 2 * each : each
      out.push({ id: `fp${out.length + 1}`, receiptNo: `FR-${20000 + out.length + 1}`, studentId: s.id, amount, lateFee: 0, lateFeeWaived: 0, date: INSTALLMENT_DUE[k].slice(0, 8) + String(2 + ((i + k) % 7)).padStart(2, '0'), mode: modes[(i + k) % 5], note: '' })
    }
  })
  return out
}
