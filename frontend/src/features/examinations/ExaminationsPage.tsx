import { ExamsSummary } from '@/features/summaries/ModuleSummaries'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Tabs } from '@/components/common/Controls'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { useExams, useLearner, useMarks } from '@/hooks/useSchoolData'
import { useAuth } from '@/features/auth/AuthContext'
import { ExamsTab } from './ExamsTab'
import { MarksTab } from './MarksTab'
import { PerformanceTab, ResultsTab } from './ResultsTab'

function MyResults() {
  const { student } = useLearner()
  const { records: exams } = useExams()
  const { records: marks } = useMarks()
  if (!student) return null
  const mine = exams.filter((e) => marks.some((m) => m.examId === e.id && m.studentId === student.id))
  return (
    <>
      <PageHeader title="Results" description={`${student.name}. Open an examination to see the report card.`} />
      <ExamsSummary />
      <div className="grid gap-4 sm:grid-cols-2">
        {mine.map((e) => (
          <Link key={e.id} to={`/examinations/report/${e.id}/${student.id}`}>
            <Card tone="accent" className="flex items-center gap-4 p-5 transition-shadow hover:shadow-[var(--shadow-lift)]"><span className="gloss grid size-11 place-items-center rounded-xl text-white"><FileText className="size-5" /></span><div><p className="font-bold">{e.name}</p><StatusBadge>{e.type}</StatusBadge></div></Card>
          </Link>
        ))}
        {mine.length === 0 && <Card className="p-8 text-center text-sm text-muted sm:col-span-2">No results have been published yet.</Card>}
      </div>
    </>
  )
}

export function ExaminationsPage() {
  const { isLearner } = useLearner()
  const { user } = useAuth()
  const canEnter = user?.role === 'teacher' || user?.role === 'institution_admin'
  const [tab, setTab] = useState(user?.role === 'teacher' ? 'marks' : 'exams')
  if (isLearner) return <MyResults />
  const tabs = [{ value: 'exams', label: 'Exams and timetable' }, ...(canEnter ? [{ value: 'marks', label: 'Marks entry' }] : []), { value: 'results', label: 'Results' }, { value: 'performance', label: 'Class performance' }]
  return (
    <>
      <PageHeader title="Examinations" description="Schedules, marks, grades, report cards and class performance." />
      <Tabs value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'exams' && <ExamsTab />}
      {tab === 'marks' && canEnter && <MarksTab />}
      {tab === 'results' && <ResultsTab />}
      {tab === 'performance' && <PerformanceTab />}
    </>
  )
}
