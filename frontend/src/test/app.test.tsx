import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'
import { navByRole } from '@/lib/navigation'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<Providers><RouterProvider router={router} /></Providers>)
}

beforeEach(() => localStorage.clear())

describe('demo auth and routing', () => {
  it('redirects signed-out users to login', async () => {
    renderAt('/dashboard')
    expect(await screen.findByText(/Sign in to EDUCORE/i)).toBeInTheDocument()
  })

  it('shows validation errors for a bad email', async () => {
    renderAt('/login')
    const email = screen.getByLabelText('Email')
    await userEvent.clear(email)
    await userEvent.type(email, 'nope')
    await userEvent.click(screen.getByRole('button', { name: /sign in as/i }))
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
  })

  it('signs in as a chosen role and shows that role’s dashboard', async () => {
    renderAt('/login')
    await userEvent.click(screen.getByLabelText(/Teacher/))
    await userEvent.click(screen.getByRole('button', { name: /sign in as teacher/i }))
    expect(await screen.findByText(/Teacher dashboard/i)).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: /main navigation/i })
    expect(within(nav).getByText('Marks entry')).toBeInTheDocument()
    expect(within(nav).queryByText('Institutions')).not.toBeInTheDocument()
  })

  it('signs out back to login', async () => {
    localStorage.setItem('educore.demo.role', 'institution_admin')
    renderAt('/dashboard')
    await userEvent.click(await screen.findByRole('button', { name: /Anita Kulkarni/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: /sign out/i }))
    expect(await screen.findByText(/Sign in to EDUCORE/i)).toBeInTheDocument()
  })
})

describe('navigation config', () => {
  it('gives every role a dashboard link', () => {
    for (const groups of Object.values(navByRole)) {
      expect(groups.flatMap((g) => g.items).some((i) => i.to === '/dashboard')).toBe(true)
    }
  })
})
