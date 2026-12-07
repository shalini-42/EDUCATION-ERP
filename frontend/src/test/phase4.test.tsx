import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'
import { baseFee, summarize } from '@/lib/fees'
import { computePayroll } from '@/lib/payroll'
import { leaveDays } from '@/features/hr/HrPage'
import { seedStudents } from '@/mocks/school'
import { seedFeeAccounts, seedFeeCategories, seedFeePayments, seedFeeSettings, seedFeeStructures } from '@/mocks/finance'
import { seedSalary, seedStaff } from '@/mocks/hr'
import type { FeeAccount, FeePayment } from '@/types/school'

function renderAs(role: string, path: string) {
  localStorage.setItem('educore.demo.role', role)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<Providers><RouterProvider router={router} /></Providers>)
}
beforeEach(() => localStorage.clear())

const settings = seedFeeSettings()[0]
const noAccount: FeeAccount = { id: 'a', studentId: 's', concessionPercent: 0, concessionReason: '', discountAmount: 0, discountReason: '', extraCategoryIds: [] }
const pay = (amount: number): FeePayment => ({ id: 'p', receiptNo: 'R', studentId: 's', amount, lateFee: 0, lateFeeWaived: 0, date: '2026-07-01', mode: 'Cash', note: '' })

describe('fee maths', () => {
  it('applies concession then discount and splits into three installments', () => {
    const s = summarize(30000, { ...noAccount, concessionPercent: 10, discountAmount: 1000 }, [], settings, new Date('2026-06-01'))
    expect(s.concession).toBe(3000)
    expect(s.net).toBe(26000)
    expect(s.installments.map((i) => i.amount).reduce((a, b) => a + b, 0)).toBe(26000)
    expect(s.status).toBe('Unpaid')
  })
  it('applies payments to installments in order and charges capped late fees after the grace period', () => {
    const s = summarize(30000, noAccount, [pay(10000)], settings, new Date('2026-12-31'))
    expect(s.installments[0].paid).toBe(10000)
    expect(s.installments[1].overdue).toBe(true)
    expect(s.installments[1].lateFee).toBe(500) // capped
    expect(s.status).toBe('Overdue')
    expect(s.pending).toBe(20000)
  })
  it('reports Paid when fully settled and includes optional categories in the base', () => {
    expect(summarize(9000, noAccount, [pay(9000)], settings).status).toBe('Paid')
    const base = baseFee(seedFeeStructures()[3], { ...noAccount, extraCategoryIds: ['fc6'] }, seedFeeCategories())
    expect(base).toBe(seedFeeStructures()[3].items.reduce((n, i) => n + i.amount, 0) + 12000)
  })
  it('never seeds payments above what a student owes', () => {
    const cats = seedFeeCategories(); const structures = seedFeeStructures(); const accounts = seedFeeAccounts(); const payments = seedFeePayments()
    expect(payments.length).toBeGreaterThan(0)
    for (const st of seedStudents()) {
      const acc = accounts.find((a) => a.studentId === st.id)
      const mine = payments.filter((p) => p.studentId === st.id)
      const sum = summarize(baseFee(structures.find((x) => x.classId === st.classId), acc, cats), acc, mine, settings)
      expect(sum.paid).toBeLessThanOrEqual(sum.net)
    }
  })
})

describe('payroll and leave maths', () => {
  it('computes gross, deductions and loss of pay', () => {
    const sal = { ...seedSalary()[0], basic: 30000, hraPct: 20, da: 2000, transport: 1000, otherAllowance: 1000, pfPct: 12, professionalTax: 200, tds: 0 }
    const r = computePayroll(sal, '2026-11', 0)
    expect(r.allowances).toBe(10000)
    expect(r.gross).toBe(40000)
    expect(r.pf).toBe(3600)
    expect(r.net).toBe(40000 - 3600 - 200)
    expect(computePayroll(sal, '2026-11', 2).lopDeduction).toBe(Math.round((40000 / 26) * 2))
  })
  it('skips Sundays when counting leave days', () => {
    expect(leaveDays('2026-11-02', '2026-11-08')).toBe(6) // Mon to Sun
  })
  it('seeds staff including all ten teachers', () => {
    expect(seedStaff().filter((s) => s.department === 'Teaching')).toHaveLength(10)
  })
})

describe('Fees screens', () => {
  it('rejects a payment above the pending amount', async () => {
    renderAs('accountant', '/fees')
    const collect = (await screen.findAllByRole('button', { name: /collect/i }))[0]
    await userEvent.click(collect)
    const dialog = await screen.findByRole('dialog', { name: 'Collect fee' })
    expect(within(dialog).getByText(/Simulated payment/)).toBeInTheDocument()
    const amount = within(dialog).getByLabelText(/Amount/)
    await userEvent.clear(amount)
    await userEvent.type(amount, '99999999')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Record payment' }))
    expect(await within(dialog).findByText(/cannot exceed/)).toBeInTheDocument()
  })
  it('records a simulated payment and opens the receipt', async () => {
    renderAs('accountant', '/fees')
    await userEvent.click((await screen.findAllByRole('button', { name: /collect/i }))[0])
    const dialog = await screen.findByRole('dialog', { name: 'Collect fee' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Record payment' }))
    expect(await screen.findByText(/simulated demo document/)).toBeInTheDocument()
  })
  it('shows a parent their child’s fees only', async () => {
    renderAs('parent', '/fees')
    expect(await screen.findByText(/Aarav Patil/)).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Collection/ })).not.toBeInTheDocument()
  })
})

describe('Staff, HR, payroll and access', () => {
  it('validates the add-staff form', async () => {
    renderAs('hr_manager', '/staff')
    await userEvent.click(await screen.findByRole('button', { name: /add staff/i }))
    const dialog = await screen.findByRole('dialog', { name: 'Add staff member' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add staff member' }))
    expect(await within(dialog).findByText('Enter the full name')).toBeInTheDocument()
  })
  it('processes payroll for the current month after confirmation', async () => {
    renderAs('hr_manager', '/payroll')
    expect(await screen.findByText(/Simulated payroll/)).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: /process payroll/i }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Process' }))
    expect(await screen.findByText(/marked as processed \(simulated\)/)).toBeInTheDocument()
  })
  it('requires a reason to reject leave', async () => {
    renderAs('hr_manager', '/hr')
    await userEvent.click(await screen.findByRole('tab', { name: 'Leave' }))
    await userEvent.click((await screen.findAllByRole('button', { name: /reject/i }))[0])
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Reject leave' })).getByRole('button', { name: 'Reject' }))
    expect(await screen.findByText(/Add a short reason/)).toBeInTheDocument()
  })
  it('keeps roles out of pages that are not theirs', async () => {
    renderAs('accountant', '/payroll')
    expect(await screen.findByText(/Accountant dashboard/)).toBeInTheDocument()
  })
})
