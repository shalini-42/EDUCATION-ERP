import { Link } from 'react-router-dom'
import { CalendarCheck, ClipboardList, Clock, IndianRupee, NotebookPen } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Avatar } from '@/components/common/Controls'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { useClassLookup, useStudents } from '@/hooks/useSchoolData'

const links = [{ to: '/attendance', label: 'Attendance', icon: CalendarCheck }, { to: '/examinations', label: 'Results', icon: ClipboardList }, { to: '/fees', label: 'Fees', icon: IndianRupee }, { to: '/homework', label: 'Homework', icon: NotebookPen }, { to: '/timetable', label: 'Timetable', icon: Clock }]

/** Demo mapping: the Parent role is Sanjay Patil (p1). The other parent pages show the first child, Aarav. */
export function MyChildrenPage() {
  const { records } = useStudents()
  const { sectionLabel } = useClassLookup()
  const children = records.filter((s) => s.parentIds.includes('p1'))
  return (
    <>
      <PageHeader title="My children" description="Profiles of the children linked to your account." />
      <div className="grid gap-4 lg:grid-cols-2">
        {children.map((s, i) => (
          <Card key={s.id} className="p-5">
            <div className="flex items-center gap-4"><Avatar name={s.name} src={s.photo} size="lg" /><div className="min-w-0"><h2 className="text-lg font-bold text-royal-deep">{s.name}</h2><p className="text-sm text-muted">{sectionLabel(s.classId, s.sectionId)} · Roll {s.rollNo}</p><p className="text-xs text-muted">{s.admissionNo}</p></div><StatusBadge tone={s.status === 'Active' ? 'success' : 'warning'} className="ml-auto">{s.status}</StatusBadge></div>
            {i === 0 ? <ul className="mt-4 flex flex-wrap gap-2">{links.map(({ to, label, icon: Icon }) => <li key={to}><Link to={to} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-soft px-3 py-2 text-sm font-semibold text-royal-ink hover:bg-sky-deep"><Icon className="size-4" aria-hidden />{label}</Link></li>)}</ul>
              : <p className="mt-4 rounded-xl bg-ice px-3 py-2 text-xs text-muted">Demo note: the detail pages show only the first child, {children[0].name}.</p>}
          </Card>
        ))}
        {children.length === 0 && <Card className="p-8 text-center text-sm text-muted lg:col-span-2">No children are linked to this account.</Card>}
      </div>
    </>
  )
}
