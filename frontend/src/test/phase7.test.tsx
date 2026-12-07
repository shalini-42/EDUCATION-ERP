import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'
import { RouteError } from '@/components/common/ErrorState'
import { Modal } from '@/components/dialogs/Modal'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { createLocalRepository } from '@/services/adapters/localRepository'

beforeEach(() => localStorage.clear())

function renderAs(role: string | null, path: string) {
  if (role) localStorage.setItem('educore.demo.role', role)
  return render(<Providers><RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} /></Providers>)
}

describe('resilience', () => {
  const seed = () => [{ id: 'a1', n: 1 }, { id: 'a2', n: 2 }]
  const repo = createLocalRepository<{ id: string; n: number }>('probe', seed, 'a')

  it.each([['invalid JSON', '{nope'], ['an object', '{"a":1}'], ['null', 'null'], ['records without ids', '[{"n":1}]']])('falls back to sample data when storage holds %s', async (_label, bad) => {
    localStorage.setItem('educore.demo.probe', bad)
    expect(await repo.list()).toEqual(seed())
  })

  it('keeps valid saved data', async () => {
    localStorage.setItem('educore.demo.probe', JSON.stringify([{ id: 'z9', n: 9 }]))
    expect(await repo.list()).toEqual([{ id: 'z9', n: 9 }])
  })

  it('shows a recovery screen instead of a blank page when a route throws', async () => {
    const Boom = () => { throw new Error('boom') }
    const router = createMemoryRouter([{ errorElement: <RouteError />, children: [{ path: '/', element: <Boom /> }] }], { initialEntries: ['/'] })
    const spy = console.error; console.error = () => {}
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset demo data' })).toBeInTheDocument()
    console.error = spy
  })
})

describe('accessibility', () => {
  it('gives each signed-out page exactly one h1', async () => {
    for (const path of ['/login', '/forgot-password', '/reset-password']) {
      const { unmount } = renderAs(null, path)
      expect(await screen.findAllByRole('heading', { level: 1 })).toHaveLength(1)
      unmount()
    }
  })

  it('provides a skip link and a focusable main landmark', async () => {
    renderAs('institution_admin', '/profile')
    expect(await screen.findByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
  })

  it('hides the closed mobile menu from keyboard and screen readers', async () => {
    renderAs('institution_admin', '/profile')
    const aside = (await screen.findByLabelText('Sidebar')) as HTMLElement
    expect(aside.className).toContain('invisible')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(aside.className).toContain('translate-x-0')
    expect(aside.className).not.toMatch(/(^|\s)invisible/)
    await userEvent.keyboard('{Escape}')
    expect(aside.className).toContain('invisible')
  })

  it('labels the empty action column of tables for screen readers', () => {
    const cols: Column<{ id: string }>[] = [{ key: 'a', header: 'Name', render: () => 'x' }, { key: 'b', header: '', render: () => 'y' }]
    render(<DataTable caption="Probe" rows={[{ id: '1' }]} columns={cols} />)
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Probe, scrollable' })).toHaveAttribute('tabindex', '0')
  })

  it('keeps keyboard focus inside an open dialog', async () => {
    function Harness() {
      const [open, setOpen] = useState(true)
      return <><button>outside</button><Modal open={open} onClose={() => setOpen(false)} title="Probe dialog" footer={<button>last</button>}><input aria-label="first field" /></Modal></>
    }
    render(<Harness />)
    const dialog = screen.getByRole('dialog', { name: 'Probe dialog' })
    for (let i = 0; i < 8; i++) { await userEvent.tab(); expect(dialog.contains(document.activeElement)).toBe(true) }
    await userEvent.tab({ shift: true })
    expect(dialog.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('header search and help', () => {
  it('finds students, parents and staff for an admin and links to their pages', async () => {
    renderAs('institution_admin', '/profile')
    await userEvent.click(await screen.findByLabelText('Search students, parents and staff'))
    await userEvent.paste('Aarav')
    const links = await screen.findAllByRole('link', { name: /Aarav Patil/ })
    expect(links.map((l) => l.getAttribute('href'))).toContain('/students/s1')
  })
  it('searches staff only for the HR manager and offers no search to other roles', async () => {
    const { unmount } = renderAs('hr_manager', '/profile')
    expect(await screen.findByLabelText('Search staff')).toBeInTheDocument()
    unmount(); localStorage.clear()
    renderAs('teacher', '/profile')
    await screen.findByText('My profile')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })
  it('says so when nothing matches', async () => {
    renderAs('institution_admin', '/profile')
    await userEvent.click(await screen.findByLabelText('Search students, parents and staff'))
    await userEvent.paste('zzzzqq')
    expect(await screen.findByText(/No matches for/)).toBeInTheDocument()
  })
  it('opens the help dialog', async () => {
    renderAs('institution_admin', '/profile')
    await userEvent.click(await screen.findByRole('button', { name: 'Help' }))
    expect(await screen.findByRole('dialog', { name: 'Help and demo guide' })).toBeInTheDocument()
  })
})
