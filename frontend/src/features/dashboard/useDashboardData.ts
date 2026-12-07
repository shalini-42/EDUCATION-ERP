import { useMemo } from 'react'
import { format, parseISO, subMonths } from 'date-fns'
import { useAdmissions, useAnnouncements, useAttendance, useCalendar, useCertificates, useClassLookup, useFeePayments, useLeave, useParents, useStaff, useStudents } from '@/hooks/useSchoolData'
import { tally } from '@/features/attendance/attendanceUtils'
import { useFeeBook } from '@/features/fees/useFeeBook'

const bands: [string, number, number][] = [['Nursery–UKG', 1, 3], ['Class 1–2', 4, 5], ['Class 3–5', 6, 8], ['Class 6–8', 9, 11], ['Class 9–10', 12, 13], ['Class 11–12', 14, 15]]

/** Live figures for the Institution Admin and Principal dashboards, and the analytics overview. */
export function useDashboardData() {
  const { records: students } = useStudents()
  const { records: staff } = useStaff()
  const { records: parents } = useParents()
  const { records: sheets } = useAttendance()
  const { records: admissions } = useAdmissions()
  const { records: payments } = useFeePayments()
  const { records: calendar } = useCalendar()
  const { records: announcements } = useAnnouncements()
  const { records: leave } = useLeave()
  const { records: certs } = useCertificates()
  const { classes } = useClassLookup()
  const book = useFeeBook()

  return useMemo(() => {
    const active = students.filter((s) => s.status === 'Active')
    const studentSheets = sheets.filter((s) => s.scope === 'student')
    const dates = [...new Set(studentSheets.map((s) => s.date))].sort()
    const pctFor = (date: string) => tally(studentSheets.filter((s) => s.date === date).flatMap((s) => Object.values(s.entries))).percent
    const latest = dates[dates.length - 1]
    const attendanceTrend = dates.slice(-6).map((d) => ({ day: format(parseISO(d), 'dd MMM'), present: pctFor(d) }))

    const byYear = new Map<string, number>()
    students.forEach((s) => byYear.set(s.admittedOn.slice(0, 4), (byYear.get(s.admittedOn.slice(0, 4)) ?? 0) + 1))
    const enrollment = [...byYear.entries()].sort().map(([year], i, all) => ({ month: year, students: all.slice(0, i + 1).reduce((sum, [, n]) => sum + n, 0) }))

    const months = Array.from({ length: 6 }, (_, i) => format(subMonths(new Date(), 5 - i), 'yyyy-MM'))
    const feeByMonth = months.map((m) => ({ month: format(parseISO(`${m}-01`), 'MMM'), collected: Math.round(payments.filter((p) => p.date.startsWith(m)).reduce((n, p) => n + p.amount + p.lateFee, 0) / 1000) / 100, pending: 0 }))

    const distribution = bands.map(([band, from, to]) => ({ band, students: active.filter((s) => { const o = classes.find((c) => c.id === s.classId)?.order ?? 0; return o >= from && o <= to }).length })).filter((b) => b.students > 0)

    const today = format(new Date(), 'yyyy-MM-dd')
    const events = [
      ...calendar.filter((c) => c.date >= today).map((c) => ({ id: c.id, title: c.title, date: c.date })),
      ...announcements.filter((a) => a.kind === 'Event' && a.eventDate && a.eventDate >= today).map((a) => ({ id: a.id, title: a.title, date: a.eventDate! })),
    ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)

    const activities = [
      ...[...payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2).map((p) => ({ at: p.date, text: `Fee receipt ${p.receiptNo} recorded` })),
      ...[...announcements].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 1).map((a) => ({ at: a.date, text: `Published: ${a.title}` })),
      ...[...certs].sort((a, b) => b.issuedOn.localeCompare(a.issuedOn)).slice(0, 1).map((c) => ({ at: c.issuedOn, text: `${c.type} certificate ${c.certNo} issued` })),
      ...[...leave].sort((a, b) => b.appliedOn.localeCompare(a.appliedOn)).slice(0, 1).map((l) => ({ at: l.appliedOn, text: `Leave application ${l.status.toLowerCase()}` })),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4)

    const net = book.rows.reduce((n, r) => n + r.summary.net, 0)
    const paid = book.rows.reduce((n, r) => n + r.summary.paid, 0)
    return {
      counts: { students: active.length, teachers: staff.filter((s) => s.department === 'Teaching' && s.status !== 'Resigned').length, otherStaff: staff.filter((s) => s.department !== 'Teaching' && s.status !== 'Resigned').length, parents: parents.length, classes: classes.length, sections: classes.reduce((n, c) => n + c.sections.length, 0) },
      attendanceToday: latest ? { percent: pctFor(latest), date: latest } : null,
      attendanceTrend, enrollment, feeByMonth, distribution,
      fees: { collected: paid, pending: Math.max(0, net - paid), rate: net ? Math.round((paid / net) * 100) : 0 },
      recentAdmissions: [...admissions].sort((a, b) => b.appliedOn.localeCompare(a.appliedOn)).slice(0, 4),
      events, activities,
      gender: { male: active.filter((s) => s.gender === 'Male').length, female: active.filter((s) => s.gender === 'Female').length },
    }
  }, [students, staff, parents, sheets, admissions, payments, calendar, announcements, leave, certs, classes, book.rows])
}
