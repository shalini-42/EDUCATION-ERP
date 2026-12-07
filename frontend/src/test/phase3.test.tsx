import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Providers } from '@/app/providers'
import { routes } from '@/app/router'
import { gradeFor } from '@/lib/grading'
import { seedGrading, seedTimetable, seedMarks, seedExams } from '@/mocks/academic'
import { seedStudents } from '@/mocks/school'
import { computeResults } from '@/features/examinations/results'
import { tally } from '@/features/attendance/attendanceUtils'

function renderAs(role: string, path: string) {
  localStorage.setItem('educore.demo.role', role)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<Providers><RouterProvider router={router} /></Providers>)
}
beforeEach(() => localStorage.clear())

describe('pure logic', () => {
  it('maps percentages to grades', () => {
    const b = seedGrading()
    expect(gradeFor(95, b).grade).toBe('A1')
    expect(gradeFor(81, b).grade).toBe('A2')
    expect(gradeFor(33, b).grade).toBe('D')
    expect(gradeFor(10, b).grade).toBe('E')
  })
  it('counts late as attended in attendance percentage', () => {
    expect(tally(['Present', 'Late', 'Absent', 'Leave']).percent).toBe(50)
  })
  it('ranks results and fails a student below pass mark in any subject', () => {
    const exam = seedExams()[0]
    const students = seedStudents().filter((s) => s.sectionId === 'c10a')
    const marks = seedMarks().filter((m) => students.some((s) => s.id === m.studentId))
    const res = computeResults(exam, students, marks, seedGrading())
    expect(res.length).toBeGreaterThan(0)
    expect(res[0].rank).toBe(1)
    const lowered = marks.map((m, i) => (i === 0 ? { ...m, marks: 5 } : m))
    const r2 = computeResults(exam, students, lowered, seedGrading()).find((r) => r.student.id === marks[0].studentId)
    expect(r2?.passed).toBe(false)
  })
  it('seeds a timetable with no teacher double-booking', () => {
    const seen = new Set<string>()
    for (const e of seedTimetable()) {
      const k = `${e.day}_${e.period}_${e.teacherId}`
      expect(seen.has(k)).toBe(false)
      seen.add(k)
    }
  })
})

describe('Attendance', () => {
  it('marks a student absent and saves', async () => {
    renderAs('teacher', '/attendance')
    const group = (await screen.findAllByRole('radiogroup'))[0]
    await userEvent.click(within(group).getByLabelText('Absent'))
    await userEvent.click(screen.getByRole('button', { name: /save attendance/i }))
    expect(await screen.findByText(/Attendance saved for/)).toBeInTheDocument()
  })
  it('lets a student see their own attendance only', async () => {
    renderAs('student', '/attendance')
    expect(await screen.findByText(/Aarav Patil/)).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Daily attendance/ })).not.toBeInTheDocument()
  })
})

describe('Examinations', () => {
  it('rejects marks above the maximum', async () => {
    renderAs('teacher', '/examinations')
    const input = (await screen.findAllByLabelText(/^Marks for /))[0]
    await userEvent.clear(input)
    await userEvent.type(input, '99')
    expect(await screen.findByText(/Maximum is 50/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save marks/i })).toBeDisabled()
  })
  it('shows a report card for a student with marks', async () => {
    renderAs('institution_admin', '/examinations/report/x1/s1')
    expect(await screen.findByText(/Report card · Unit Test 1/)).toBeInTheDocument()
    expect(screen.getByText(/Rank in section/)).toBeInTheDocument()
  })
  it('stops a student opening someone else’s report card', async () => {
    renderAs('student', '/examinations/report/x1/s2')
    expect(await screen.findByText('Report card not available')).toBeInTheDocument()
  })
})

describe('Timetable and homework', () => {
  it('shows the class timetable read-only for a student', async () => {
    renderAs('student', '/timetable')
    expect(await screen.findByText(/Weekly schedule for/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Add / })).not.toBeInTheDocument()
  })
  it('validates assigning homework', async () => {
    renderAs('teacher', '/homework')
    await userEvent.click(await screen.findByRole('button', { name: /assign homework/i }))
    const dialog = await screen.findByRole('dialog', { name: 'Assign homework' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Assign' }))
    expect(await within(dialog).findByText('Enter a title')).toBeInTheDocument()
  })
})
