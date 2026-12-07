import type { PayrollEntry, SalaryStructure } from '@/types/school'

export const WORKING_DAYS = 26 // Monday to Saturday

/** Simulated payroll maths. Loss of pay (LOP) is basic plus allowances divided by 26, times unpaid leave days. */
export function computePayroll(s: SalaryStructure, month: string, unpaidDays: number): Omit<PayrollEntry, 'id' | 'status' | 'processedOn'> {
  const allowances = Math.round((s.basic * s.hraPct) / 100) + s.da + s.transport + s.otherAllowance
  const gross = s.basic + allowances
  const pf = Math.round((s.basic * s.pfPct) / 100)
  const lopDeduction = Math.round((gross / WORKING_DAYS) * unpaidDays)
  const totalDeductions = pf + s.professionalTax + s.tds + lopDeduction
  return { month, staffId: s.staffId, basic: s.basic, allowances, gross, pf, professionalTax: s.professionalTax, tds: s.tds, unpaidDays, lopDeduction, totalDeductions, net: gross - totalDeductions }
}
