import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ExportButton, Toolbar } from '@/components/common/Controls'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { SelectField } from '@/components/ui/Input'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { useClassLookup, useExams, useGrading, useMarks, useStudents, useSubjects } from '@/hooks/useSchoolData'
import { computeResults, type StudentResult } from './results'

function usePicker() {
  const { records: exams } = useExams()
  const { classes } = useClassLookup()
  const { records: students } = useStudents()
  const [examId, setExamId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const exam = exams.find((e) => e.id === examId) ?? exams.find((e) => e.id === 'x1') ?? exams[0]
  const sections = useMemo(() => classes.filter((c) => exam?.classIds.includes(c.id)).flatMap((c) => c.sections.filter((s) => students.some((st) => st.sectionId === s.id)).map((s) => ({ value: s.id, label: `${c.name}-${s.name}`, classId: c.id }))), [classes, exam, students])
  const section = sections.find((s) => s.value === sectionId) ?? sections[0]
  const picker = exam && (
    <div className="flex flex-wrap gap-3">
      <div className="w-56"><SelectField label="Examination" value={exam.id} onChange={(e) => setExamId(e.target.value)} options={exams.map((x) => ({ value: x.id, label: x.name }))} /></div>
      <div className="w-44"><SelectField label="Class and section" value={section?.value ?? ''} onChange={(e) => setSectionId(e.target.value)} options={sections} /></div>
    </div>
  )
  return { exam, section, picker, students }
}

export function ResultsTab() {
  const navigate = useNavigate()
  const { exam, section, picker, students } = usePicker()
  const { records: marks } = useMarks()
  const { records: bands } = useGrading()
  const results = exam && section ? computeResults(exam, students.filter((s) => s.sectionId === section.value && s.status === 'Active'), marks, bands) : []
  const columns: Column<StudentResult>[] = [
    { key: 'rank', header: 'Rank', sortValue: (r) => r.rank, render: (r) => r.rank },
    { key: 'name', header: 'Student', sortValue: (r) => r.student.name, render: (r) => <span className="font-semibold">{r.student.name}</span> },
    { key: 'total', header: 'Total', sortValue: (r) => r.total, render: (r) => `${r.total} / ${r.max}` },
    { key: 'pct', header: 'Percentage', sortValue: (r) => r.percent, render: (r) => `${r.percent}%` },
    { key: 'grade', header: 'Grade', render: (r) => <StatusBadge>{r.grade}</StatusBadge> },
    { key: 'res', header: 'Result', sortValue: (r) => Number(r.passed), render: (r) => <StatusBadge tone={r.passed ? 'success' : 'danger'}>{r.passed ? 'Pass' : 'Needs support'}</StatusBadge> },
  ]
  return (
    <div className="space-y-4">
      {picker}
      <Card>
        <Toolbar><p className="mr-auto text-sm text-muted">Select a student to open the report card.</p>
          <ExportButton disabled={results.length === 0} onClick={() => downloadCsv(`results-${exam?.name}-${section?.label}.csv`, results.map((r) => ({ Rank: r.rank, Student: r.student.name, Total: r.total, Max: r.max, 'Percentage': r.percent, Grade: r.grade, Result: r.passed ? 'Pass' : 'Needs support' })))} /></Toolbar>
        <DataTable caption="Student results" rows={results.map((r) => ({ ...r, id: r.student.id }))} columns={columns as Column<StudentResult & { id: string }>[]} onRowClick={(r) => exam && navigate(`/examinations/report/${exam.id}/${r.student.id}`)}
          emptyTitle="No marks entered" emptyDescription="Enter marks for this examination and section, then results appear here." />
      </Card>
    </div>
  )
}

export function PerformanceTab() {
  const { exam, section, picker, students } = usePicker()
  const { records: marks } = useMarks()
  const { records: subjects } = useSubjects()
  const { records: bands } = useGrading()
  if (!exam || !section) return null
  const roster = students.filter((s) => s.sectionId === section.value && s.status === 'Active')
  const bySubject = subjects.filter((s) => s.classIds.includes(section.classId)).map((sub) => {
    const ms = marks.filter((m) => m.examId === exam.id && m.subjectId === sub.id && roster.some((s) => s.id === m.studentId)).map((m) => m.marks)
    return { name: sub.name, count: ms.length, avg: ms.length ? Math.round((ms.reduce((a, b) => a + b, 0) / ms.length) * 10) / 10 : 0, high: ms.length ? Math.max(...ms) : 0, low: ms.length ? Math.min(...ms) : 0, passPct: ms.length ? Math.round((ms.filter((m) => m >= exam.passMarks).length / ms.length) * 100) : 0 }
  }).filter((r) => r.count > 0)
  const results = computeResults(exam, roster, marks, bands)
  const dist = [...bands].sort((a, b) => b.min - a.min).map((b) => ({ grade: b.grade, students: results.filter((r) => r.grade === b.grade).length }))
  return (
    <div className="space-y-4">
      {picker}
      {bySubject.length === 0 ? <Card className="p-8 text-center text-sm text-muted">No marks entered for this selection yet.</Card> : (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card tone="accent" className="p-5">
            <h2 className="font-bold">Subject-wise performance</h2>
            <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Subject-wise performance, scrollable">
              <table className="w-full min-w-[420px] text-sm">
                <caption className="sr-only">Subject-wise class performance</caption>
                <thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-2">Subject</th><th scope="col">Average</th><th scope="col">Highest</th><th scope="col">Lowest</th><th scope="col">Pass rate</th></tr></thead>
                <tbody className="divide-y divide-line">{bySubject.map((r) => <tr key={r.name}><td className="py-2.5 font-semibold">{r.name}</td><td>{r.avg}</td><td>{r.high}</td><td>{r.low}</td><td>{r.passPct}%</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
          <Card tone="accent" className="p-5">
            <h2 className="font-bold">Grade distribution</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dist} margin={{ left: -20, right: 8, top: 12 }}>
                <CartesianGrid vertical={false} stroke="#E5EAF3" strokeDasharray="3 3" />
                <XAxis dataKey="grade" tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5EAF3', fontSize: 12 }} />
                <Bar dataKey="students" name="Students" fill="#315EFB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}
    </div>
  )
}
