import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { eachDayOfInterval, format, getDay, parseISO } from 'date-fns'
import { Check, Plus, X } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ExportButton, FilterDropdown, Tabs, Toolbar } from '@/components/common/Controls'
import { StatCard } from '@/components/common/StatCard'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, SelectField, TextareaField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { CalendarClock, CalendarX, UserCheck, Users } from 'lucide-react'
import { downloadCsv } from '@/lib/csv'
import { useAttendance, useLeave, useStaff } from '@/hooks/useSchoolData'
import { MarkSheet } from '@/features/attendance/MarkSheet'
import { tally } from '@/features/attendance/attendanceUtils'
import type { LeaveRequest, LeaveType } from '@/types/school'

const ENTITLEMENT: Record<Exclude<LeaveType, 'Unpaid'>, number> = { Casual: 12, Sick: 10, Earned: 15 }
const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM') } catch { return d } }
const todayIso = () => format(new Date(), 'yyyy-MM-dd')
const tone = { Pending: 'warning', Approved: 'success', Rejected: 'danger' } as const

/** Calendar days between the dates, inclusive, skipping Sundays. */
export const leaveDays = (from: string, to: string) => eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).filter((d) => getDay(d) !== 0).length

const schema = z.object({ staffId: z.string().min(1, 'Choose a staff member'), type: z.enum(['Casual', 'Sick', 'Earned', 'Unpaid']), from: z.string().min(1, 'Choose the first day'), to: z.string().min(1, 'Choose the last day'), reason: z.string().trim().min(5, 'Give a short reason') })
  .refine((v) => !v.from || !v.to || v.to >= v.from, { path: ['to'], message: 'The last day cannot be before the first day' })
type Values = z.infer<typeof schema>

function useBalances() {
  const { records } = useLeave()
  return (staffId: string, type: LeaveType) => type === 'Unpaid' ? Infinity : ENTITLEMENT[type] - records.filter((l) => l.staffId === staffId && l.type === type && l.status === 'Approved').reduce((n, l) => n + l.days, 0)
}

function LeaveTab() {
  const toast = useToast()
  const { records, create, update } = useLeave()
  const { records: staff } = useStaff()
  const balance = useBalances()
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [decide, setDecide] = useState<{ req: LeaveRequest; approve: boolean } | null>(null)
  const [note, setNote] = useState('')
  const { register, handleSubmit, reset, watch, setError, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  useEffect(() => { if (open) reset({ staffId: '', type: 'Casual', from: '', to: '', reason: '' }) }, [open, reset])
  const name = (id: string) => staff.find((s) => s.id === id)?.name ?? 'Former staff member'
  const rows = records.filter((l) => !status || l.status === status).sort((a, b) => b.appliedOn.localeCompare(a.appliedOn))
  const w = watch()

  const submit = handleSubmit((v) => {
    const days = leaveDays(v.from, v.to)
    if (days < 1) return setError('to', { message: 'The selected dates contain no working days' })
    if (balance(v.staffId, v.type) < days) return setError('type', { message: `Only ${balance(v.staffId, v.type)} ${v.type.toLowerCase()} leave day(s) left` })
    create.mutate({ ...v, days, status: 'Pending', appliedOn: todayIso(), decisionNote: '' }, { onSuccess: () => toast.success('Leave application submitted') })
    setOpen(false)
  })
  const columns: Column<LeaveRequest>[] = [
    { key: 's', header: 'Staff member', sortValue: (l) => name(l.staffId), render: (l) => <div><p className="font-semibold">{name(l.staffId)}</p><p className="text-xs text-muted">{l.reason}</p></div> },
    { key: 't', header: 'Type', render: (l) => l.type },
    { key: 'd', header: 'Dates', sortValue: (l) => l.from, render: (l) => `${fmt(l.from)} to ${fmt(l.to)} (${l.days}d)` },
    { key: 'st', header: 'Status', sortValue: (l) => l.status, render: (l) => <div><StatusBadge tone={tone[l.status]}>{l.status}</StatusBadge>{l.decisionNote && <p className="mt-1 text-xs text-muted">{l.decisionNote}</p>}</div> },
    { key: 'a', header: '', className: 'text-right', render: (l) => l.status === 'Pending' ? (
      <div className="flex justify-end gap-1"><Button size="sm" variant="secondary" onClick={() => { setDecide({ req: l, approve: false }); setNote('') }}><X className="size-4" /> Reject</Button><Button size="sm" onClick={() => { setDecide({ req: l, approve: true }); setNote('') }}><Check className="size-4" /> Approve</Button></div>) : null },
  ]
  return (
    <Card>
      <Toolbar><FilterDropdown label="Status" value={status} onChange={setStatus} options={['Pending', 'Approved', 'Rejected'].map((s) => ({ value: s, label: s }))} /><Button className="ml-auto" onClick={() => setOpen(true)}><Plus className="size-4" /> Apply for leave</Button></Toolbar>
      <DataTable caption="Leave applications" rows={rows} columns={columns} emptyTitle="No leave applications" />
      <Modal open={open} onClose={() => setOpen(false)} size="md" title="Apply for leave" description="Sundays are not counted." footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit}>Submit</Button></>}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Staff member" placeholder="Choose" error={errors.staffId?.message} options={staff.filter((s) => s.status !== 'Resigned').map((s) => ({ value: s.id, label: s.name }))} {...register('staffId')} />
            <SelectField label="Leave type" error={errors.type?.message} options={['Casual', 'Sick', 'Earned', 'Unpaid'].map((t) => ({ value: t, label: t }))} {...register('type')} />
            <DatePicker label="From" error={errors.from?.message} {...register('from')} />
            <DatePicker label="To" error={errors.to?.message} {...register('to')} />
          </div>
          {w.staffId && w.type !== 'Unpaid' && <p className="text-xs text-muted">Balance: {balance(w.staffId, w.type)} {w.type.toLowerCase()} day(s) left this year.</p>}
          <TextareaField label="Reason" error={errors.reason?.message} {...register('reason')} />
        </form>
      </Modal>
      <Modal open={!!decide} onClose={() => setDecide(null)} size="sm" title={decide?.approve ? 'Approve leave' : 'Reject leave'} description={decide ? `${name(decide.req.staffId)}, ${decide.req.days} day(s)` : undefined}
        footer={<><Button variant="secondary" onClick={() => setDecide(null)}>Cancel</Button><Button variant={decide?.approve ? 'primary' : 'danger'} onClick={() => {
          if (!decide) return
          if (!decide.approve && note.trim().length < 3) return toast.error('Add a short reason for the rejection.')
          update.mutate({ id: decide.req.id, patch: { status: decide.approve ? 'Approved' : 'Rejected', decisionNote: note.trim() } }, { onSuccess: () => toast.success(`Leave ${decide.approve ? 'approved' : 'rejected'}`) }); setDecide(null)
        }}>{decide?.approve ? 'Approve' : 'Reject'}</Button></>}>
        <TextareaField label={decide?.approve ? 'Note (optional)' : 'Reason for rejection'} value={note} onChange={(e) => setNote(e.target.value)} />
      </Modal>
    </Card>
  )
}

function ReportsTab() {
  const { records: staff } = useStaff()
  const { records: sheets } = useAttendance()
  const { records: leave } = useLeave()
  const balance = useBalances()
  const active = staff.filter((s) => s.status !== 'Resigned')
  const rows = active.map((s) => ({ id: s.id, name: s.name, dept: s.department, att: tally(sheets.filter((x) => x.scope === 'staff' && s.id in x.entries).map((x) => x.entries[s.id])), taken: leave.filter((l) => l.staffId === s.id && l.status === 'Approved').reduce((n, l) => n + l.days, 0), casual: balance(s.id, 'Casual'), sick: balance(s.id, 'Sick'), earned: balance(s.id, 'Earned') }))
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'n', header: 'Staff member', sortValue: (r) => r.name, render: (r) => <div><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.dept}</p></div> },
    { key: 'a', header: 'Attendance', sortValue: (r) => r.att.percent, render: (r) => <StatusBadge tone={r.att.percent >= 90 ? 'success' : r.att.percent >= 75 ? 'warning' : 'danger'}>{r.att.total ? `${r.att.percent}%` : 'No data'}</StatusBadge> },
    { key: 't', header: 'Leave taken', sortValue: (r) => r.taken, render: (r) => `${r.taken} days` },
    { key: 'c', header: 'Casual left', render: (r) => r.casual },
    { key: 's', header: 'Sick left', render: (r) => r.sick },
    { key: 'e', header: 'Earned left', render: (r) => r.earned },
  ]
  return (
    <Card>
      <Toolbar><h2 className="mr-auto font-bold">Staff attendance and leave balances</h2><ExportButton onClick={() => downloadCsv('hr-report.csv', rows.map((r) => ({ Name: r.name, Department: r.dept, 'Attendance %': r.att.percent, 'Leave taken': r.taken, 'Casual left': r.casual, 'Sick left': r.sick, 'Earned left': r.earned })))} /></Toolbar>
      <DataTable caption="HR report" rows={rows} columns={columns} pageSize={10} />
    </Card>
  )
}

export function HrPage() {
  const { records: staff } = useStaff()
  const { records: leave } = useLeave()
  const { records: sheets } = useAttendance()
  const [tab, setTab] = useState('attendance')
  const today = sheets.find((s) => s.scope === 'staff' && s.date === todayIso())
  const present = today ? Object.values(today.entries).filter((e) => e === 'Present' || e === 'Late').length : 0
  return (
    <>
      <PageHeader title="HR" description="Employee attendance, leave management and HR reports." />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active staff" value={String(staff.filter((s) => s.status === 'Active').length)} icon={Users} />
        <StatCard label="On leave" value={String(staff.filter((s) => s.status === 'On Leave').length)} icon={CalendarX} />
        <StatCard label="Pending leave requests" value={String(leave.filter((l) => l.status === 'Pending').length)} icon={CalendarClock} />
        <StatCard label="Present today" value={today ? String(present) : 'Not marked'} icon={UserCheck} />
      </section>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'attendance', label: 'Employee attendance' }, { value: 'leave', label: 'Leave' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'attendance' && <HrAttendance />}
      {tab === 'leave' && <LeaveTab />}
      {tab === 'reports' && <ReportsTab />}
    </>
  )
}

function HrAttendance() {
  const { records: staff } = useStaff()
  const [date, setDate] = useState(todayIso())
  return (
    <div className="space-y-4">
      <div className="w-44"><DatePicker label="Date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value || todayIso())} /></div>
      <MarkSheet key={date} scope="staff" scopeId="staff" date={date} people={staff.filter((s) => s.status !== 'Resigned').map((s) => ({ id: s.id, name: s.name, sub: `${s.designation} · ${s.department}` }))} />
    </div>
  )
}
