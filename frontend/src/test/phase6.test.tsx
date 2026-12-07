import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'
import { daysLeft, mrrOf, overLimit } from '@/lib/platform'
import { navByRole } from '@/lib/navigation'
import { seedInstitutions, seedPlans, seedSchoolSettings } from '@/mocks/platform'

function renderAs(role: string, path: string) {
  localStorage.setItem('educore.demo.role', role)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<Providers><RouterProvider router={router} /></Providers>)
}
beforeEach(() => localStorage.clear())

describe('platform logic and seeds', () => {
  const plans = seedPlans(); const inst = seedInstitutions()
  it('counts MRR only for active, paying subscriptions', () => {
    const active = inst.find((i) => i.status === 'Active' && i.planId === 'pl2')!
    expect(mrrOf(active, plans)).toBe(4999)
    expect(mrrOf({ ...active, status: 'Suspended' }, plans)).toBe(0)
    expect(mrrOf(inst.find((i) => i.status === 'Trial')!, plans)).toBe(0)
  })
  it('seeds exactly one institution over its plan limit (the upsell demo) and valid date ranges', () => {
    expect(inst.filter((i) => overLimit(i, plans)).map((i) => i.name)).toEqual(['Sunrise Academy'])
    for (const i of inst) expect(i.subscriptionEnd > i.subscriptionStart).toBe(true)
    expect(daysLeft(inst.find((i) => i.status === 'Expired')!)).toBeLessThan(0)
  })
  it('gives every school role menu entries that all lead to real routes', () => {
    for (const role of Object.keys(navByRole) as (keyof typeof navByRole)[]) {
      const items = navByRole[role].flatMap((g) => g.items)
      expect(items.filter((i) => !i.to), `${role} has disabled menu items`).toHaveLength(0)
    }
  })
  it('seeds a valid school profile', () => {
    const s = seedSchoolSettings()[0]
    expect(s.pincode).toMatch(/^\d{6}$/); expect(s.term1End < s.term2Start).toBe(true)
  })
})

describe('Super Admin', () => {
  it('shows platform MRR on the dashboard', async () => {
    renderAs('super_admin', '/dashboard')
    expect(await screen.findByText('Platform overview')).toBeInTheDocument()
    expect(screen.getByText('Monthly recurring revenue')).toBeInTheDocument()
  })
  it('validates a new institution', async () => {
    renderAs('super_admin', '/institutions')
    await userEvent.click(await screen.findByRole('button', { name: /add institution/i }))
    const d = await screen.findByRole('dialog', { name: 'Add institution' })
    await userEvent.click(within(d).getByRole('button', { name: 'Add institution' }))
    expect(await within(d).findByText('Enter the institution name')).toBeInTheDocument()
  })
  it('blocks a plan change when students exceed the new plan’s limit', async () => {
    renderAs('super_admin', '/plans')
    await userEvent.click(await screen.findByRole('tab', { name: 'Subscription management' }))
    const row = (await screen.findByText('St. Anne’s High School')).closest('tr')!
    await userEvent.click(within(row).getByRole('button', { name: 'Change plan' }))
    const d = await screen.findByRole('dialog', { name: 'Change plan' })
    await userEvent.selectOptions(within(d).getByLabelText('New plan'), within(d).getAllByRole('option').find((o) => /^Starter/.test(o.textContent ?? '')) as HTMLOptionElement)
    await userEvent.click(within(d).getByRole('button', { name: 'Change plan' }))
    expect(await within(d).findByText(/above the Starter limit/)).toBeInTheDocument()
  })
  it('keeps school staff out of the platform pages', async () => {
    renderAs('institution_admin', '/institutions')
    expect(await screen.findByText(/Welcome back/)).toBeInTheDocument()
  })
})

describe('School settings, reports and dashboards', () => {
  it('rejects an invalid school profile', async () => {
    renderAs('institution_admin', '/settings')
    const pin = await screen.findByLabelText('PIN code')
    await userEvent.clear(pin); await userEvent.type(pin, '12')
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByText('PIN code must be 6 digits.')).toBeInTheDocument()
  })
  it('updates the school name in the header after saving', async () => {
    renderAs('institution_admin', '/settings')
    await screen.findByDisplayValue(/Saraswati Vidya Mandir/)
    const name = screen.getByLabelText('School name')
    fireEvent.change(name, { target: { value: 'Greenwood Public School' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByText('School profile saved')).toBeInTheDocument()
    expect((await screen.findAllByText('Greenwood Public School')).length).toBeGreaterThan(0)
  })
  it('shows an accountant only the fee report', async () => {
    renderAs('accountant', '/reports')
    expect(await screen.findByText('Fee report')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Payroll' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Students' })).not.toBeInTheDocument()
  })
  it('lets the principal see reports but not settings', async () => {
    const { unmount } = renderAs('principal', '/reports')
    expect(await screen.findByRole('tab', { name: 'Students' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Payroll' })).not.toBeInTheDocument()
    unmount(); localStorage.clear()
    renderAs('principal', '/settings')
    expect(await screen.findByText(/Welcome back/)).toBeInTheDocument()
  })
  it('builds the admin dashboard from live data', async () => {
    renderAs('institution_admin', '/dashboard')
    expect(await screen.findByText(/boys,/)).toBeInTheDocument()
    expect(screen.getByText('Fees collected')).toBeInTheDocument()
  })
  it('shows a parent live figures and their children', async () => {
    const { unmount } = renderAs('parent', '/dashboard')
    expect(await screen.findByText('Fee pending')).toBeInTheDocument()
    unmount(); localStorage.clear()
    renderAs('parent', '/children')
    expect(await screen.findByText('My children', { selector: 'h1' })).toBeInTheDocument()
    expect((await screen.findAllByText(/Aarav Patil/)).length).toBeGreaterThan(0)
  })
  it('flags students for review and offers to promote only eligible ones', async () => {
    renderAs('institution_admin', '/academics')
    await userEvent.click(await screen.findByRole('tab', { name: 'Promotion rules' }))
    expect(await screen.findByText(/of \d+ eligible/)).toBeInTheDocument()
    expect((await screen.findAllByText(/Needs review|Eligible/)).length).toBeGreaterThan(0)
  })
  it('validates promotion rules', async () => {
    renderAs('institution_admin', '/academics')
    await userEvent.click(await screen.findByRole('tab', { name: 'Promotion rules' }))
    const att = await screen.findByLabelText('Minimum attendance (%)')
    await userEvent.clear(att); await userEvent.type(att, '150')
    await userEvent.click(screen.getByRole('button', { name: 'Save rules' }))
    expect(await screen.findByText(/Use whole numbers/)).toBeInTheDocument()
  })
})
