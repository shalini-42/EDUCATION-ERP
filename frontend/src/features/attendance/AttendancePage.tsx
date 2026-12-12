import { AttendanceSummary } from '@/features/summaries/ModuleSummaries'
import { useMemo, useState } from 'react'
import { format, startOfMonth } from 'date-fns'
import { PageHeader } from '@/components/common/PageHeader'
import { ExportButton, Tabs, Toolbar } from '@/components/common/Controls'
import { StatCard } from '@/components/common/StatCard'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, SelectField } from '@/components/ui/Input'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { CalendarCheck, CalendarX, Percent } from 'lucide-react'
import { downloadCsv } from '@/lib/csv'
import { useAttendance, useClassLookup, useLearner, useStaff, useStudents } from '@/hooks/useSchoolData'
import type { Student } from '@/types/school'
import { AttendanceCalendar } from './AttendanceCalendar'
import { MarkSheet } from './MarkSheet'
import { statusesFor, tally } from './attendanceUtils'
import { useAuth } from '@/features/auth/AuthContext'

const todayIso = () => format(new Date(), 'yyyy-MM-dd')

function useSectionOptions() {
  const { classes } = useClassLookup()
  const { records: students } = useStudents()
  return useMemo(() => classes.flatMap((c) => c.sections.filter((s) => students.some((st) => st.sectionId === s.id)).map((s) => ({ value: s.id, label: `${c.name}-${s.name}`, classId: c.id }))), [classes, students])
}

function SectionPicker({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return <div className="w-44"><SelectField label="Class and section" value={value} onChange={(e) => onChange(e.target.value)} options={options} /></div>
}

function MarkTab({ options }: { options: ReturnType<typeof useSectionOptions> }) {
  const { records: students } = useStudents()
  const { user } = useAuth()
  const [picked, setSection] = useState('')
  const section = picked || options[0]?.value || ''
  const [date, setDate] = useState(todayIso())
  const people = students.filter((s) => s.sectionId === section && s.status === 'Active').sort((a, b) => a.rollNo - b.rollNo).map((s) => ({ id: s.id, name: s.name, sub: `Roll ${s.rollNo}` }))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3"><SectionPicker value={section} onChange={setSection} options={options} /><div className="w-44"><DatePicker label="Date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value || todayIso())} /></div></div>
      <MarkSheet key={`${section}_${date}`} scope="student" scopeId={section} date={date} people={people} readOnly={user?.role === 'principal'} />
    </div>
  )
}

function StaffTab() {
  const { records: staff } = useStaff()
  const [date, setDate] = useState(todayIso())
  const { user } = useAuth()
  return (
    <div className="space-y-4">
      <div className="w-44"><DatePicker label="Date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value || todayIso())} /></div>
      <MarkSheet key={date} scope="staff" scopeId="staff" date={date} people={staff.filter((s) => s.status !== 'Resigned').map((t) => ({ id: t.id, name: t.name, sub: t.designation }))} readOnly={user?.role === 'principal'} />
    </div>
  )
}

function MonthlyTab({ options }: { options: ReturnType<typeof useSectionOptions> }) {
  const { records: sheets } = useAttendance()
  const { records: students } = useStudents()
  const [picked, setSection] = useState('')
  const section = picked || options[0]?.value || ''
  const [month, setMonth] = useState(startOfMonth(new Date()))
  const [selected, setSelected] = useState('')
  const monthKey = format(month, 'yyyy-MM')
  const inMonth = (s: { date: string }) => s.date.startsWith(monthKey)
  const roster = students.filter((s) => s.sectionId === section && s.status === 'Active')
  const stat = (id: string) => tally(statusesFor(sheets.filter((s) => s.scopeId === section), id, inMonth))
  const chosen = roster.find((s) => s.id === selected) ?? roster[0]
  const statusByDate = Object.fromEntries(sheets.filter((s) => s.scopeId === section && chosen && chosen.id in s.entries).map((s) => [s.date, s.entries[chosen!.id]]))

  const columns: Column<Student>[] = [
    { key: 'name', header: 'Student', sortValue: (s) => s.name, render: (s) => <span className="font-semibold">{s.name}</span> },
    { key: 'p', header: 'Present', sortValue: (s) => stat(s.id).Present, render: (s) => stat(s.id).Present },
    { key: 'a', header: 'Absent', sortValue: (s) => stat(s.id).Absent, render: (s) => stat(s.id).Absent },
    { key: 'l', header: 'Late', render: (s) => stat(s.id).Late },
    { key: 'lv', header: 'Leave', render: (s) => stat(s.id).Leave },
    { key: 'pct', header: 'Attendance', sortValue: (s) => stat(s.id).percent, render: (s) => { const p = stat(s.id).percent; return <StatusBadge tone={p >= 90 ? 'success' : p >= 75 ? 'warning' : 'danger'}>{p}%</StatusBadge> } },
  ]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <SectionPicker value={section} onChange={(v) => { setSection(v); setSelected('') }} options={options} />
        <ExportButton disabled={roster.length === 0} onClick={() => downloadCsv(`attendance-${section}-${monthKey}.csv`, roster.map((s) => { const t = stat(s.id); return { Student: s.name, Present: t.Present, Absent: t.Absent, Late: t.Late, Leave: t.Leave, 'Attendance %': t.percent } }))} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Card><DataTable caption="Monthly attendance" rows={roster} columns={columns} onRowClick={(s) => setSelected(s.id)} emptyTitle="No students in this section" /></Card>
        <Card tone="accent" className="p-5">
          <p className="mb-3 text-sm text-muted">Calendar for <span className="font-semibold text-ink">{chosen?.name ?? 'no student'}</span>. Select a row to change.</p>
          <AttendanceCalendar month={month} onMonthChange={setMonth} statusByDate={statusByDate} />
        </Card>
      </div>
    </div>
  )
}

function ReportsTab({ options }: { options: ReturnType<typeof useSectionOptions> }) {
  const { records: sheets } = useAttendance()
  const { records: students } = useStudents()
  const rows = options.map((o) => {
    const all = students.filter((s) => s.sectionId === o.value && s.status === 'Active').flatMap((s) => statusesFor(sheets.filter((x) => x.scopeId === o.value), s.id))
    return { id: o.value, label: o.label, ...tally(all) }
  })
  const low = students.filter((s) => s.status === 'Active').map((s) => ({ s, t: tally(statusesFor(sheets.filter((x) => x.scopeId === s.sectionId), s.id)) })).filter((x) => x.t.total > 0 && x.t.percent < 85).sort((a, b) => a.t.percent - b.t.percent)
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'c', header: 'Class', sortValue: (r) => r.label, render: (r) => <span className="font-semibold">{r.label}</span> },
    { key: 'd', header: 'Records', sortValue: (r) => r.total, render: (r) => r.total },
    { key: 'ab', header: 'Absences', render: (r) => r.Absent },
    { key: 'pct', header: 'Attendance', sortValue: (r) => r.percent, render: (r) => <StatusBadge tone={r.percent >= 90 ? 'success' : r.percent >= 75 ? 'warning' : 'danger'}>{r.percent}%</StatusBadge> },
  ]
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <Toolbar><h2 className="mr-auto font-bold">Class-wise attendance</h2><ExportButton onClick={() => downloadCsv('class-attendance.csv', rows.map((r) => ({ Class: r.label, Records: r.total, Absences: r.Absent, 'Attendance %': r.percent })))} /></Toolbar>
        <DataTable caption="Class-wise attendance" rows={rows} columns={columns} pageSize={10} />
      </Card>
      <Card tone="accent" className="p-5">
        <h2 className="font-bold">Students below 85%</h2>
        <p className="text-xs text-muted">Late counts as attended. Last 30 school days.</p>
        <ul className="mt-3 divide-y divide-line">
          {low.slice(0, 10).map(({ s, t }) => <li key={s.id} className="flex items-center justify-between py-2.5 text-sm"><span className="font-semibold">{s.name}</span><StatusBadge tone={t.percent >= 75 ? 'warning' : 'danger'}>{t.percent}%</StatusBadge></li>)}
          {low.length === 0 && <li className="py-3 text-sm text-muted">Everyone is at 85% or above.</li>}
        </ul>
      </Card>
    </div>
  )
}

function MyAttendance() {
  const { student } = useLearner()
  const { records: sheets } = useAttendance()
  const [month, setMonth] = useState(startOfMonth(new Date()))
  if (!student) return null
  const mine = sheets.filter((s) => s.scopeId === student.sectionId && student.id in s.entries)
  const t = tally(mine.map((s) => s.entries[student.id]))
  const statusByDate = Object.fromEntries(mine.map((s) => [s.date, s.entries[student.id]]))
  return (
    <>
      <PageHeader title="Attendance" description={`${student.name}. Last 30 school days.`} />
      <AttendanceSummary />
      <section className="grid gap-4 sm:grid-cols-3"><StatCard label="Attendance" value={`${t.percent}%`} icon={Percent} /><StatCard label="Days present" value={String(t.Present + t.Late)} icon={CalendarCheck} /><StatCard label="Days absent" value={String(t.Absent)} icon={CalendarX} /></section>
      <Card tone="accent" className="max-w-xl p-5"><AttendanceCalendar month={month} onMonthChange={setMonth} statusByDate={statusByDate} /></Card>
    </>
  )
}

export function AttendancePage() {
  const { isLearner } = useLearner()
  const { user } = useAuth()
  const options = useSectionOptions()
  const [tab, setTab] = useState('mark')
  if (isLearner) return <MyAttendance />
  return (
    <>
      <PageHeader title="Attendance" description={user?.role === 'principal' ? 'Review attendance across the school. The principal view is read-only.' : 'Mark daily attendance and review it by month, class and staff.'} />
      <AttendanceSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'mark', label: 'Daily attendance' }, { value: 'monthly', label: 'Monthly and calendar' }, { value: 'staff', label: 'Staff attendance' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'mark' && <MarkTab options={options} />}
      {tab === 'monthly' && <MonthlyTab options={options} />}
      {tab === 'staff' && <StaffTab />}
      {tab === 'reports' && <ReportsTab options={options} />}
    </>
  )
}
