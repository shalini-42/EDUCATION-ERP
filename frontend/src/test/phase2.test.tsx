import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'

function renderAs(role: string, path: string) {
  localStorage.setItem('educore.demo.role', role)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<Providers><RouterProvider router={router} /></Providers>)
}
beforeEach(() => localStorage.clear())

describe('Students', () => {
  it('lists, searches and shows an empty state', async () => {
    renderAs('institution_admin', '/students')
    expect(await screen.findByText(/Showing 1–8 of/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Search by name or admission no.'), 'zzzz-no-match')
    expect(await screen.findByText('No students match')).toBeInTheDocument()
  })

  it('paginates', async () => {
    renderAs('institution_admin', '/students')
    await screen.findByText(/Showing 1–8 of/)
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(await screen.findByText(/Showing 9–16 of/)).toBeInTheDocument()
  })

  it('validates the add-student form', async () => {
    renderAs('institution_admin', '/students')
    await userEvent.click(await screen.findByRole('button', { name: /add student/i }))
    const dialog = await screen.findByRole('dialog', { name: 'Add student' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add student' }))
    expect(await within(dialog).findByText('Enter the student’s full name')).toBeInTheDocument()
    expect(within(dialog).getByText('Enter a 10-digit Indian mobile number')).toBeInTheDocument()
  })

  it('deletes with confirmation', async () => {
    renderAs('institution_admin', '/students')
    const before = await screen.findByText(/of 48$/)
    expect(before).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /^Delete / })[0])
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Delete students?' })).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText(/of 47$/)).toBeInTheDocument()
  })
})

describe('Admissions', () => {
  it('approves an applicant from the detail dialog', async () => {
    renderAs('institution_admin', '/admissions')
    const rows = await screen.findAllByRole('row')
    const newRow = rows.find((r) => within(r).queryByText('New'))!
    await userEvent.click(newRow)
    await userEvent.click(await screen.findByRole('button', { name: /approve/i }))
    expect(await screen.findByText(/marked as Approved/)).toBeInTheDocument()
  })
})

describe('Classes and access', () => {
  it('creates a class and rejects duplicates', async () => {
    renderAs('institution_admin', '/classes')
    await userEvent.click(await screen.findByRole('button', { name: /create class/i }))
    const dialog = await screen.findByRole('dialog', { name: 'Create class' })
    await userEvent.type(within(dialog).getByLabelText('Class name'), 'Class 1')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create class' }))
    expect(await within(dialog).findByText(/already exists/)).toBeInTheDocument()
    await userEvent.clear(within(dialog).getByLabelText('Class name'))
    await userEvent.type(within(dialog).getByLabelText('Class name'), 'Class 11 Science')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create class' }))
    expect(await screen.findByText('Class 11 Science')).toBeInTheDocument()
  })

  it('keeps students pages away from teachers', async () => {
    renderAs('teacher', '/students')
    expect(await screen.findByText(/Teacher dashboard/)).toBeInTheDocument()
  })
})
