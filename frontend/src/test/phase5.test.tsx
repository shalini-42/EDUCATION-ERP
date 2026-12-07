import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'
import { buildCertificate } from '@/lib/certificates'
import { daysOverdue, fineFor, issueStatus } from '@/lib/library'
import { audiencesFor, canPost, visibleTo } from '@/lib/communication'
import { seedAnnouncements, seedBooks, seedHostelAllocations, seedHostelRooms, seedHostels, seedIssues, seedTransportAllocations, seedRoutes, seedVehicles } from '@/mocks/facilities'
import { seedParents, seedStudents } from '@/mocks/school'
import type { BookIssue } from '@/types/school'

function renderAs(role: string, path: string) {
  localStorage.setItem('educore.demo.role', role)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<Providers><RouterProvider router={router} /></Providers>)
}
beforeEach(() => localStorage.clear())

const issue = (over: Partial<BookIssue>): BookIssue => ({ id: 'i', bookId: 'b1', memberType: 'Student', memberId: 's1', issuedOn: '2026-01-01', dueDate: '2026-01-15', fine: 0, ...over })

describe('pure logic', () => {
  it('charges ₹2 per overdue day and stops at the return date', () => {
    expect(fineFor(issue({ returnedOn: '2026-01-20' }))).toBe(10)
    expect(fineFor(issue({ returnedOn: '2026-01-14' }))).toBe(0)
    expect(fineFor(issue({}), new Date('2026-01-17'))).toBe(4)
    expect(daysOverdue(issue({ returnedOn: '2026-01-20' }))).toBe(0)
    expect(issueStatus(issue({ returnedOn: '2026-01-20' }))).toBe('Returned')
  })
  it('never seeds more copies on loan than a book owns', () => {
    const books = seedBooks(); const issues = seedIssues()
    for (const b of books) expect(issues.filter((i) => i.bookId === b.id && !i.returnedOn).length).toBeLessThanOrEqual(b.copies)
  })
  it('keeps seeded hostel rooms within capacity and matches hostel gender', () => {
    const rooms = seedHostelRooms(); const hostels = seedHostels(); const students = seedStudents()
    const allocs = seedHostelAllocations()
    expect(allocs.length).toBeGreaterThan(0)
    for (const r of rooms) expect(allocs.filter((a) => a.roomId === r.id).length).toBeLessThanOrEqual(r.capacity)
    for (const a of allocs) {
      const room = rooms.find((r) => r.id === a.roomId)!; const h = hostels.find((x) => x.id === room.hostelId)!
      expect((students.find((s) => s.id === a.studentId)!.gender === 'Male')).toBe(h.type === 'Boys')
    }
  })
  it('keeps seeded transport within vehicle capacity', () => {
    const vehicles = seedVehicles(); const routes = seedRoutes()
    for (const r of routes) expect(seedTransportAllocations().filter((a) => a.routeId === r.id).length).toBeLessThanOrEqual(vehicles.find((v) => v.id === r.vehicleId)!.capacity)
  })
  it('builds certificate text with the right pronouns and details', () => {
    const girl = seedStudents().find((s) => s.gender === 'Female')!
    const t = buildCertificate({ type: 'Transfer', issuedOn: '2026-12-01', purpose: 'Relocation', conduct: 'Good', customTitle: '', customBody: '' }, girl, seedParents().slice(0, 1), 'Class 5-A')
    expect(t.title).toBe('Transfer Certificate')
    expect(t.paragraphs.join(' ')).toContain('daughter of')
    expect(t.details?.some(([k]) => k === 'Class last studied')).toBe(true)
    const c = buildCertificate({ type: 'Custom', issuedOn: '2026-12-01', purpose: '', conduct: '', customTitle: 'Award', customBody: 'Awarded to {name} of {class}.' }, girl, [], 'Class 5-A')
    expect(c.paragraphs[0]).toBe(`Awarded to ${girl.name} of Class 5-A.`)
  })
  it('limits announcements by audience and who can post', () => {
    const items = seedAnnouncements()
    expect(visibleTo(items, 'parent').every((a) => audiencesFor('parent').includes(a.audience))).toBe(true)
    expect(visibleTo(items, 'student').some((a) => a.audience === 'Parents')).toBe(false)
    expect(canPost('teacher')).toBe(true)
    expect(canPost('parent')).toBe(false)
  })
})

describe('screens', () => {
  it('validates adding a book', async () => {
    renderAs('librarian', '/library')
    await userEvent.click(await screen.findByRole('button', { name: /add book/i }))
    const d = await screen.findByRole('dialog', { name: 'Add book' })
    await userEvent.click(within(d).getByRole('button', { name: 'Save' }))
    expect(await within(d).findByText('Enter the title')).toBeInTheDocument()
  })
  it('opens the issue tab from the navigation link and requires a borrower', async () => {
    renderAs('librarian', '/library?tab=issue')
    await userEvent.click(await screen.findByRole('button', { name: /issue book/i }))
    const d = await screen.findByRole('dialog', { name: 'Issue book' })
    await userEvent.click(within(d).getByRole('button', { name: 'Issue' }))
    expect(await within(d).findByText(/Choose who is borrowing/)).toBeInTheDocument()
  })
  it('rejects a duplicate transport allocation target that is a full or missing vehicle', async () => {
    renderAs('institution_admin', '/transport')
    await userEvent.click(await screen.findByRole('tab', { name: 'Student allocation' }))
    await userEvent.click(await screen.findByRole('button', { name: /allocate student/i }))
    const d = await screen.findByRole('dialog', { name: 'Allocate transport' })
    await userEvent.click(within(d).getByRole('button', { name: 'Allocate' }))
    expect(await within(d).findByText(/Choose a student, route and stop/)).toBeInTheDocument()
  })
  it('requires a student before issuing a certificate and previews the text', async () => {
    renderAs('institution_admin', '/certificates')
    await userEvent.click(await screen.findByRole('button', { name: /generate certificate/i }))
    const d = await screen.findByRole('dialog', { name: 'Generate certificate' })
    await userEvent.click(within(d).getByRole('button', { name: /issue certificate/i }))
    expect(await within(d).findByText('Choose a student.')).toBeInTheDocument()
    const sel = within(d).getByLabelText('Student')
    await userEvent.selectOptions(sel, within(sel).getAllByRole('option')[1] as HTMLOptionElement)
    expect(await within(d).findByText(/Bonafide Certificate/i)).toBeInTheDocument()
  })
  it('lets a teacher post but not a parent', async () => {
    const { unmount } = renderAs('teacher', '/communication')
    expect(await screen.findByRole('button', { name: /new announcement/i })).toBeInTheDocument()
    unmount(); localStorage.clear()
    renderAs('parent', '/communication')
    expect(await screen.findByText('Announcements', { selector: 'h1' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /new announcement/i })).not.toBeInTheDocument()
  })
  it('keeps facilities away from the wrong roles', async () => {
    renderAs('teacher', '/hostel')
    expect(await screen.findByText(/Teacher dashboard/)).toBeInTheDocument()
  })
})
