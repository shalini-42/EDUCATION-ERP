import { addMonths, eachDayOfInterval, endOfMonth, format, getDay, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import type { AttendanceStatus } from '@/types/school'
import { statusDot, statuses } from './attendanceUtils'

export function AttendanceCalendar({ month, onMonthChange, statusByDate }: { month: Date; onMonthChange: (d: Date) => void; statusByDate: Record<string, AttendanceStatus> }) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) })
  const lead = (getDay(days[0]) + 6) % 7 // Monday-first grid
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Button size="icon" variant="ghost" aria-label="Previous month" onClick={() => onMonthChange(addMonths(month, -1))}><ChevronLeft className="size-4" /></Button>
        <h2 className="font-bold">{format(month, 'MMMM yyyy')}</h2>
        <Button size="icon" variant="ghost" aria-label="Next month" onClick={() => onMonthChange(addMonths(month, 1))}><ChevronRight className="size-4" /></Button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-1 font-semibold text-muted">{d}</div>)}
        {Array.from({ length: lead }, (_, i) => <div key={`b${i}`} />)}
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd')
          const st = statusByDate[key]
          return (
            <div key={key} title={st ? `${format(d, 'dd MMM')}: ${st}` : format(d, 'dd MMM')} className={cn('grid aspect-square place-items-center rounded-lg border text-sm', st ? 'border-line bg-white font-semibold' : 'border-transparent text-muted')}>
              <span>{format(d, 'd')}</span>
              {st && <span role="img" aria-label={st} className={cn('-mt-2 size-1.5 rounded-full', statusDot[st])} />}
            </div>
          )
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-4 text-xs text-muted">{statuses.map((s) => <li key={s} className="flex items-center gap-1.5"><span className={cn('size-2 rounded-full', statusDot[s])} />{s}</li>)}</ul>
    </div>
  )
}
