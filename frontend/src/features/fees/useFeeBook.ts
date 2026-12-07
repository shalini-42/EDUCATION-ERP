import { useMemo } from 'react'
import { baseFee, summarize, type FeeSummary } from '@/lib/fees'
import { useFeeAccounts, useFeeCategories, useFeePayments, useFeeSettings, useFeeStructures, useStudents } from '@/hooks/useSchoolData'
import type { FeeAccount, FeePayment, Student } from '@/types/school'

export interface FeeRow { id: string; student: Student; account?: FeeAccount; payments: FeePayment[]; summary: FeeSummary }

/** One place that joins students, structures, accounts and payments into per-student fee summaries. */
export function useFeeBook() {
  const { records: students } = useStudents()
  const { records: structures } = useFeeStructures()
  const { records: accounts } = useFeeAccounts()
  const { records: payments } = useFeePayments()
  const { records: categories } = useFeeCategories()
  const { settings } = useFeeSettings()
  const rows = useMemo<FeeRow[]>(() => students.filter((s) => s.status === 'Active').map((student) => {
    const account = accounts.find((a) => a.studentId === student.id)
    const mine = payments.filter((p) => p.studentId === student.id)
    return { id: student.id, student, account, payments: mine, summary: summarize(baseFee(structures.find((x) => x.classId === student.classId), account, categories), account, mine, settings) }
  }), [students, structures, accounts, payments, categories, settings])
  return { rows, payments, categories, settings, students }
}

export const statusTone = { Paid: 'success', Partial: 'warning', Overdue: 'danger', Unpaid: 'neutral' } as const
