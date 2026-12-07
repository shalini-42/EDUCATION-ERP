import type { AttendanceSheet, AttendanceStatus } from '@/types/school'

export const statuses: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Leave']
export const attendanceTone = { Present: 'success', Absent: 'danger', Late: 'warning', Leave: 'neutral' } as const
export const statusDot: Record<AttendanceStatus, string> = { Present: 'bg-success', Absent: 'bg-danger', Late: 'bg-warning', Leave: 'bg-royal-bright' }

export interface Tally { Present: number; Absent: number; Late: number; Leave: number; total: number; percent: number }

/** Late counts as attended. Leave is excused but still counts in the total. */
export function tally(statusList: AttendanceStatus[]): Tally {
  const t: Tally = { Present: 0, Absent: 0, Late: 0, Leave: 0, total: statusList.length, percent: 0 }
  statusList.forEach((s) => { t[s] += 1 })
  t.percent = t.total ? Math.round(((t.Present + t.Late) / t.total) * 100) : 0
  return t
}

export function statusesFor(sheets: AttendanceSheet[], personId: string, filter?: (s: AttendanceSheet) => boolean) {
  return sheets.filter((s) => (!filter || filter(s)) && personId in s.entries).map((s) => s.entries[personId])
}
