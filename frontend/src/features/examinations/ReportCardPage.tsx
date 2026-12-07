import { Link, useParams } from 'react-router-dom'
import { Printer, UserX } from 'lucide-react'
import { Breadcrumbs } from '@/components/common/Controls'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { gradeFor } from '@/lib/grading'
import { SchoolLetterhead } from '@/components/common/SchoolLetterhead'
import { useClassLookup, useExams, useGrading, useLearner, useMarks, useStudents, useSubjects } from '@/hooks/useSchoolData'
import { computeResults } from './results'

export function ReportCardPage() {
  const { examId, studentId } = useParams()
  const { records: exams } = useExams()
  const { records: students } = useStudents()
  const { records: marks } = useMarks()
  const { records: subjects } = useSubjects()
  const { records: bands } = useGrading()
  const { sectionLabel } = useClassLookup()
  const { isLearner, student: learner } = useLearner()
  const exam = exams.find((e) => e.id === examId)
  const student = students.find((s) => s.id === studentId)
  const allowed = !isLearner || learner?.id === studentId

  if (!exam || !student || !allowed) return <Card><EmptyState icon={UserX} title="Report card not available" description="The examination or student could not be found." action={<Link to="/examinations"><Button>Back to examinations</Button></Link>} /></Card>

  const peers = students.filter((s) => s.sectionId === student.sectionId && s.status === 'Active')
  const result = computeResults(exam, peers, marks, bands).find((r) => r.student.id === student.id)
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Deleted subject'

  return (
    <>
      <div className="print:hidden"><Breadcrumbs items={[{ label: 'Examinations', to: '/examinations' }, { label: `${student.name}, ${exam.name}` }]} /></div>
      <div className="flex justify-end print:hidden"><Button onClick={() => window.print()}><Printer className="size-4" /> Print report card</Button></div>
      <Card className="mx-auto w-full max-w-3xl p-6 sm:p-8 print:max-w-none print:border-0 print:shadow-none">
        <div className="border-b border-line pb-5"><SchoolLetterhead subtitle={`Report card · ${exam.name} · Academic year 2026-27`} /></div>
        <dl className="grid gap-3 py-5 text-sm sm:grid-cols-4">
          {[['Student', student.name], ['Admission no.', student.admissionNo], ['Class', sectionLabel(student.classId, student.sectionId)], ['Roll no.', String(student.rollNo)]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
        </dl>
        {!result ? <p className="rounded-xl bg-ice p-4 text-sm text-muted">No marks have been entered for this student in {exam.name}.</p> : (
          <>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Subject-wise marks, scrollable">
              <table className="w-full min-w-[420px] text-sm">
                <caption className="sr-only">Subject-wise marks</caption>
                <thead><tr className="border-y border-line bg-ice/70 text-left text-xs text-muted"><th scope="col" className="px-3 py-2">Subject</th><th scope="col">Marks</th><th scope="col">Out of</th><th scope="col">Grade</th></tr></thead>
                <tbody className="divide-y divide-line">{result.subjects.map((s) => <tr key={s.subjectId}><td className="px-3 py-2.5 font-semibold">{subjectName(s.subjectId)}</td><td>{s.marks}</td><td>{exam.maxMarks}</td><td>{gradeFor((s.marks / exam.maxMarks) * 100, bands).grade}</td></tr>)}</tbody>
                <tfoot><tr className="border-t-2 border-line font-bold"><td className="px-3 py-3">Total</td><td>{result.total}</td><td>{result.max}</td><td>{result.grade}</td></tr></tfoot>
              </table>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
              <p>Percentage <span className="font-bold">{result.percent}%</span></p>
              <p>Rank in section <span className="font-bold">{result.rank} of {peers.length}</span></p>
              <StatusBadge tone={result.passed ? 'success' : 'danger'}>{result.passed ? 'Pass' : 'Needs support in one or more subjects'}</StatusBadge>
            </div>
            <p className="mt-6 text-xs text-muted">Grading: {[...bands].sort((a, b) => b.min - a.min).map((b) => `${b.grade} ${b.min}+`).join(', ')}. Demo report card with sample data.</p>
          </>
        )}
      </Card>
    </>
  )
}
