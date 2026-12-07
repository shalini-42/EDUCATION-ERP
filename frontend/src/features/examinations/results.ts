import { gradeFor } from '@/lib/grading'
import type { Exam, GradeBand, MarkRecord, Student } from '@/types/school'

export interface StudentResult {
  student: Student
  subjects: { subjectId: string; marks: number }[]
  total: number
  max: number
  percent: number
  grade: string
  passed: boolean
  rank: number
}

/** Rank by percentage; a student passes only if every subject is at or above the pass mark. */
export function computeResults(exam: Exam, students: Student[], marks: MarkRecord[], bands: GradeBand[]): StudentResult[] {
  const rows = students.flatMap((student) => {
    const subjects = marks.filter((m) => m.examId === exam.id && m.studentId === student.id).map((m) => ({ subjectId: m.subjectId, marks: m.marks }))
    if (subjects.length === 0) return []
    const total = subjects.reduce((n, s) => n + s.marks, 0)
    const max = subjects.length * exam.maxMarks
    const percent = Math.round((total / max) * 1000) / 10
    return [{ student, subjects, total, max, percent, grade: gradeFor(percent, bands).grade, passed: subjects.every((s) => s.marks >= exam.passMarks), rank: 0 }]
  })
  rows.sort((a, b) => b.percent - a.percent)
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].percent === r.percent ? rows[i - 1].rank : i + 1 })
  return rows
}

export function examStatus(exam: Exam, now = new Date()) {
  const today = now.toISOString().slice(0, 10)
  return today < exam.startDate ? 'Upcoming' : today > exam.endDate ? 'Completed' : 'Ongoing'
}
