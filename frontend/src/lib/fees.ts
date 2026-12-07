import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { FeeAccount, FeeCategory, FeePayment, FeeSettings, FeeStructure } from '@/types/school'

export const INSTALLMENT_DUE = ['2026-07-10', '2026-10-10', '2027-01-10']

export interface Installment { n: number; due: string; amount: number; paid: number; overdue: boolean; lateFee: number }
export interface FeeSummary {
  base: number; concession: number; discount: number; net: number; paid: number; pending: number
  lateFeeDue: number; lateFeePaid: number; lateOutstanding: number; installments: Installment[]
  status: 'Paid' | 'Partial' | 'Overdue' | 'Unpaid'
}

export function baseFee(structure: FeeStructure | undefined, account: FeeAccount | undefined, categories: FeeCategory[]) {
  const core = (structure?.items ?? []).reduce((n, i) => n + i.amount, 0)
  const extras = (account?.extraCategoryIds ?? []).reduce((n, id) => n + (categories.find((c) => c.id === id)?.defaultAmount ?? 0), 0)
  return core + extras
}

/** Payments are applied to installments in order. Late fee applies to each overdue, unpaid installment after the grace period. */
export function summarize(base: number, account: FeeAccount | undefined, payments: FeePayment[], settings: FeeSettings, today = new Date()): FeeSummary {
  const concession = Math.round((base * (account?.concessionPercent ?? 0)) / 100)
  const discount = account?.discountAmount ?? 0
  const net = Math.max(0, base - concession - discount)
  const each = Math.floor(net / 3)
  const amounts = [each, each, net - 2 * each]
  const paid = payments.reduce((n, p) => n + p.amount, 0)
  let left = paid
  const installments = amounts.map((amount, i): Installment => {
    const applied = Math.min(left, amount); left -= applied
    const due = INSTALLMENT_DUE[i]
    const daysLate = differenceInCalendarDays(today, parseISO(due))
    const overdue = applied < amount && daysLate > 0
    const lateDays = Math.max(0, daysLate - settings.graceDays)
    return { n: i + 1, due, amount, paid: applied, overdue, lateFee: overdue ? Math.min(settings.lateFeeCap, lateDays * settings.lateFeePerDay) : 0 }
  })
  const lateFeeDue = installments.reduce((n, i) => n + i.lateFee, 0)
  const lateFeePaid = payments.reduce((n, p) => n + p.lateFee + p.lateFeeWaived, 0)
  const pending = Math.max(0, net - paid)
  const status = pending === 0 ? 'Paid' : installments.some((i) => i.overdue) ? 'Overdue' : paid > 0 ? 'Partial' : 'Unpaid'
  return { base, concession, discount, net, paid, pending, lateFeeDue, lateFeePaid, lateOutstanding: Math.max(0, lateFeeDue - lateFeePaid), installments, status }
}
