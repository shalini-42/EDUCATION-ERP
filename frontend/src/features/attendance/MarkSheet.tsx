import { useState } from 'react'
import { Save } from 'lucide-react'
import { Avatar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { Users } from 'lucide-react'
import { useAttendance } from '@/hooks/useSchoolData'
import { cn } from '@/lib/utils'
import type { AttendanceStatus } from '@/types/school'
import { statuses, tally } from './attendanceUtils'

export interface Person { id: string; name: string; sub?: string }

const activeStyle: Record<AttendanceStatus, string> = { Present: 'bg-success-solid text-white', Absent: 'bg-danger-solid text-white', Late: 'bg-warning-solid text-white', Leave: 'bg-royal text-white' }

export function MarkSheet({ scope, scopeId, date, people, readOnly = false }: { scope: 'student' | 'staff' | 'hostel'; scopeId: string; date: string; people: Person[]; readOnly?: boolean }) {
  const toast = useToast()
  const { records, upsert } = useAttendance()
  const sheetId = `${scopeId}_${date}`
  const saved = records.find((r) => r.id === sheetId)
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({})
  const current = (id: string): AttendanceStatus => draft[id] ?? saved?.entries[id] ?? 'Present'
  const counts = tally(people.map((p) => current(p.id)))

  if (people.length === 0) return <Card><EmptyState icon={Users} title="No one to mark" description="There are no active students in this section." /></Card>

  const save = () => {
    upsert.mutate([{ id: sheetId, scope, scopeId, date, entries: Object.fromEntries(people.map((p) => [p.id, current(p.id)])) }], { onSuccess: () => { setDraft({}); toast.success(`Attendance saved for ${date}`) } })
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <p className="text-sm text-muted">{saved ? 'Saved earlier. Changes replace it.' : 'Not marked yet. Everyone starts as present.'}</p>
        <p className="ml-auto text-sm font-semibold">{counts.Present} present · {counts.Absent} absent · {counts.Late} late · {counts.Leave} on leave</p>
        {!readOnly && <>
          <Button size="sm" variant="secondary" onClick={() => setDraft(Object.fromEntries(people.map((p) => [p.id, 'Present'])))}>Mark all present</Button>
          <Button size="sm" onClick={save}><Save className="size-4" /> Save attendance</Button>
        </>}
      </div>
      <ul className="divide-y divide-line">
        {people.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3"><Avatar name={p.name} size="sm" /><div><p className="text-sm font-semibold">{p.name}</p>{p.sub && <p className="text-xs text-muted">{p.sub}</p>}</div></div>
            <div role="radiogroup" aria-label={`Attendance for ${p.name}`} className="flex gap-1 rounded-xl bg-ice p-1">
              {statuses.map((s) => (
                <label key={s} className={cn('cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-royal-bright/25', current(p.id) === s ? activeStyle[s] : 'text-muted hover:bg-white', readOnly && 'pointer-events-none')}>
                  <input type="radio" className="sr-only" name={`${sheetId}-${p.id}`} checked={current(p.id) === s} onChange={() => setDraft({ ...draft, [p.id]: s })} />{s}
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
