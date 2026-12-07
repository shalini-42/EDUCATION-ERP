import { addDays, format, isWeekend, subDays } from 'date-fns'
import { seedClasses, seedStudents, seedSubjects } from '@/mocks/school'
import { seedStaff } from '@/mocks/hr'
import type { AttendanceSheet, AttendanceStatus, CalendarEvent, Exam, ExamSlot, GradeBand, Homework, HomeworkSubmission, MarkRecord, TimetableEntry } from '@/types/school'
import { DAYS } from '@/types/school'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const today = () => new Date()

export const PERIODS = [
  { n: 1, time: '8:00–8:45' }, { n: 2, time: '8:45–9:30' }, { n: 3, time: '9:30–10:15' }, { n: 4, time: '10:30–11:15' },
  { n: 5, time: '11:15–12:00' }, { n: 6, time: '12:45–1:30' }, { n: 7, time: '1:30–2:15' },
]

export const seedGrading = (): GradeBand[] => [
  { id: 'g1', min: 91, grade: 'A1', remark: 'Outstanding' }, { id: 'g2', min: 81, grade: 'A2', remark: 'Excellent' },
  { id: 'g3', min: 71, grade: 'B1', remark: 'Very good' }, { id: 'g4', min: 61, grade: 'B2', remark: 'Good' },
  { id: 'g5', min: 51, grade: 'C1', remark: 'Satisfactory' }, { id: 'g6', min: 41, grade: 'C2', remark: 'Fair' },
  { id: 'g7', min: 33, grade: 'D', remark: 'Needs improvement' }, { id: 'g8', min: 0, grade: 'E', remark: 'Below pass mark' },
]

export const seedCalendar = (): CalendarEvent[] => [
  { id: 'ev1', title: 'Gandhi Jayanti', date: '2026-10-02', type: 'Holiday' }, { id: 'ev2', title: 'Diwali break begins', date: '2026-11-07', type: 'Holiday' },
  { id: 'ev3', title: 'Christmas', date: '2026-12-25', type: 'Holiday' }, { id: 'ev4', title: 'Republic Day', date: '2027-01-26', type: 'Holiday' },
  { id: 'ev5', title: 'Holi', date: '2027-03-04', type: 'Holiday' }, { id: 'ev6', title: 'Annual Day', date: '2026-12-19', type: 'Event' },
  { id: 'ev7', title: 'Parent–teacher meeting', date: '2026-12-13', type: 'Event' }, { id: 'ev8', title: 'Annual sports meet', date: '2027-01-15', type: 'Event' },
]

const sectionsWithStudents = () => seedClasses().filter((c) => c.order >= 4 && c.order <= 13).flatMap((c) => c.sections.map((s) => ({ cls: c, sec: s })))

function recentSchoolDays(n: number) {
  const out: string[] = []
  let d = today()
  while (out.length < n) { if (!isWeekend(d)) out.push(iso(d)); d = subDays(d, 1) }
  return out
}

export const seedAttendance = (): AttendanceSheet[] => {
  const students = seedStudents()
  const days = recentSchoolDays(30)
  const sheets: AttendanceSheet[] = []
  const pick = (seed: number): AttendanceStatus => { const m = seed % 23; return m === 0 ? 'Absent' : m === 5 ? 'Late' : m === 11 ? 'Leave' : m === 17 ? 'Absent' : 'Present' }
  sectionsWithStudents().forEach(({ sec }) => {
    const roster = students.filter((s) => s.sectionId === sec.id && s.status === 'Active')
    if (!roster.length) return
    days.forEach((date, di) => {
      sheets.push({ id: `${sec.id}_${date}`, scope: 'student', scopeId: sec.id, date, entries: Object.fromEntries(roster.map((s, si) => [s.id, pick(Number(s.id.slice(1)) * 7 + di * 3 + si)])) })
    })
  })
  days.forEach((date, di) => sheets.push({ id: `staff_${date}`, scope: 'staff', scopeId: 'staff', date, entries: Object.fromEntries(seedStaff().filter((t) => t.status !== 'Resigned').map((t, ti) => [t.id, (di + ti * 5) % 19 === 0 ? 'Leave' : (di + ti) % 13 === 0 ? 'Late' : 'Present'])) }))
  return sheets
}

export const seedExams = (): Exam[] => {
  const t = today()
  const all = seedClasses().filter((c) => c.order >= 4).map((c) => c.id)
  return [
    { id: 'x1', name: 'Unit Test 1', type: 'Unit Test', startDate: iso(subDays(t, 30)), endDate: iso(subDays(t, 25)), maxMarks: 50, passMarks: 17, classIds: all },
    { id: 'x2', name: 'Unit Test 2', type: 'Unit Test', startDate: iso(addDays(t, 5)), endDate: iso(addDays(t, 10)), maxMarks: 50, passMarks: 17, classIds: all },
    { id: 'x3', name: 'Half Yearly Examination', type: 'Half Yearly', startDate: iso(addDays(t, 40)), endDate: iso(addDays(t, 50)), maxMarks: 100, passMarks: 33, classIds: all },
  ]
}

export const seedExamSlots = (): ExamSlot[] => {
  const subjects = seedSubjects()
  const exams = seedExams()
  const out: ExamSlot[] = []
  exams.forEach((x) => {
    seedClasses().filter((c) => x.classIds.includes(c.id)).forEach((c) => {
      const subs = subjects.filter((s) => s.classIds.includes(c.id) && s.category !== 'Co-curricular')
      let d = new Date(x.startDate)
      subs.forEach((s, i) => {
        while (isWeekend(d)) d = addDays(d, 1)
        out.push({ id: `${x.id}_${c.id}_${s.id}`, examId: x.id, classId: c.id, subjectId: s.id, date: iso(d), time: '9:00–11:00', room: `Hall ${1 + (i % 3)}` })
        d = addDays(d, 1)
      })
    })
  })
  return out
}

export const seedMarks = (): MarkRecord[] => {
  const subjects = seedSubjects()
  const out: MarkRecord[] = []
  seedStudents().filter((s) => s.status !== 'Transferred').forEach((st) => {
    subjects.filter((sub) => sub.classIds.includes(st.classId) && sub.category !== 'Co-curricular').forEach((sub, i) => {
      const n = Number(st.id.slice(1))
      const marks = Math.max(8, Math.min(50, 22 + ((n * 13 + i * 17) % 27)))
      out.push({ id: `x1_${st.id}_${sub.id}`, examId: 'x1', studentId: st.id, subjectId: sub.id, marks })
    })
  })
  return out
}

/** Greedy generation: no teacher is booked into two sections in the same slot. */
export const seedTimetable = (): TimetableEntry[] => {
  const subjects = seedSubjects()
  const out: TimetableEntry[] = []
  const busy = new Set<string>()
  sectionsWithStudents().forEach(({ cls, sec }, k) => {
    const subs = subjects.filter((s) => s.classIds.includes(cls.id))
    DAYS.forEach((day, di) => PERIODS.forEach((p, pi) => {
      for (let tries = 0; tries < subs.length; tries++) {
        const sub = subs[(pi + di * 2 + k + tries) % subs.length]
        const key = `${day}_${p.n}_${sub.teacherId}`
        if (busy.has(key)) continue
        busy.add(key)
        out.push({ id: `${sec.id}_${day}_${p.n}`, sectionId: sec.id, classId: cls.id, day, period: p.n, subjectId: sub.id, teacherId: sub.teacherId ?? '', room: `Room ${100 + cls.order * 2 + (sec.name === 'B' ? 1 : 0)}` })
        break
      }
    }))
  })
  return out
}

export const seedHomework = (): Homework[] => {
  const t = today()
  const rows: [string, string, string, string, number, number][] = [
    ['Chapter 5 exercises', 'Solve questions 1 to 12 from Exercise 5.2.', 'c10', 'sub4', -6, 2],
    ['Essay: My favourite festival', 'Write 200 words. Use at least five new vocabulary words.', 'c9', 'sub1', -4, 3],
    ['Plant cell diagram', 'Draw and label a plant cell. Submit on A4 paper.', 'c9', 'sub5', -3, 4],
    ['Map work: Rivers of India', 'Mark and label the 8 major rivers.', 'c8', 'sub6', -2, 5],
    ['Hindi vyakaran worksheet', 'Complete the worksheet on sandhi.', 'c8', 'sub2', -1, 1],
    ['Fractions practice', 'Complete page 48.', 'c5', 'sub4', -5, -1],
    ['Reading log', 'Read one story and write three lines about it.', 'c6', 'sub1', -2, 6],
    ['Newton’s laws questions', 'Answer questions 1 to 8 at the end of the chapter.', 'c13', 'sub7', -3, 2],
  ]
  return rows.map(([title, description, classId, subjectId, a, d], i) => ({
    id: `h${i + 1}`, title, description, classId, sectionId: `${classId}a`, subjectId, teacherId: seedSubjects().find((s) => s.id === subjectId)?.teacherId ?? 't1',
    assignedOn: iso(addDays(t, a)), dueDate: iso(addDays(t, d)), attachments: i % 3 === 0 ? [{ name: 'worksheet.pdf', size: 120000 }] : [],
  }))
}

export const seedSubmissions = (): HomeworkSubmission[] => {
  const hw = seedHomework()
  const students = seedStudents()
  const out: HomeworkSubmission[] = []
  hw.forEach((h) => students.filter((s) => s.sectionId === h.sectionId && s.status === 'Active').forEach((s, i) => {
    const status = (Number(s.id.slice(1)) + i) % 3 === 0 ? 'Pending' : (Number(s.id.slice(1)) + i) % 7 === 0 ? 'Late' : 'Submitted'
    out.push({ id: `${h.id}_${s.id}`, homeworkId: h.id, studentId: s.id, status, submittedOn: status === 'Pending' ? undefined : h.assignedOn, feedback: status === 'Submitted' && i % 2 === 0 ? 'Neat work. Well done.' : '' })
  }))
  return out
}
