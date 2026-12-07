import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { useCalendar, useGrading } from '@/hooks/useSchoolData'
import type { CalendarEvent, GradeBand } from '@/types/school'

export function GradingTab() {
  const toast = useToast()
  const { records, create, remove, update } = useGrading()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ min: '', grade: '', remark: '' })
  const [error, setError] = useState('')
  const sorted = [...records].sort((a, b) => b.min - a.min)
  const add = () => {
    const min = Number(f.min)
    if (f.min === '' || !Number.isInteger(min) || min < 0 || min > 100) return setError('Enter a whole number from 0 to 100 for the minimum percentage.')
    if (!f.grade.trim()) return setError('Enter a grade label, for example A1.')
    if (records.some((r) => r.min === min)) return setError(`A grade already starts at ${min}%.`)
    create.mutate({ min, grade: f.grade.trim(), remark: f.remark.trim() }, { onSuccess: () => toast.success('Grade added') })
    setOpen(false); setF({ min: '', grade: '', remark: '' }); setError('')
  }
  const columns: Column<GradeBand>[] = [
    { key: 'g', header: 'Grade', render: (g) => <StatusBadge>{g.grade}</StatusBadge> },
    { key: 'min', header: 'From', render: (g) => { const i = sorted.findIndex((x) => x.id === g.id); return `${g.min}% ${i === 0 ? 'and above' : `to ${sorted[i - 1].min - 1}%`}` } },
    { key: 'r', header: 'Remark', render: (g) => g.remark || '—' },
    { key: 'a', header: '', className: 'w-16 text-right', render: (g) => <Button size="icon" variant="ghost" aria-label={`Delete grade ${g.grade}`} disabled={g.min === 0} title={g.min === 0 ? 'The lowest grade covers 0% and cannot be removed' : undefined} onClick={() => remove.mutate([g.id])}><Trash2 className="size-4 text-danger-ink" /></Button> },
  ]
  void update
  return (
    <Card>
      <Toolbar><p className="mr-auto text-sm text-muted">Used for report cards, results and class performance.</p><Button onClick={() => { setError(''); setOpen(true) }}><Plus className="size-4" /> Add grade</Button></Toolbar>
      <DataTable caption="Grading scale" rows={sorted} columns={columns} pageSize={10} />
      <Modal open={open} onClose={() => setOpen(false)} size="sm" title="Add grade" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={add}>Add grade</Button></>}>
        <div className="space-y-4">
          <FormField label="Minimum percentage" inputMode="numeric" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
          <FormField label="Grade" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })} />
          <FormField label="Remark (optional)" value={f.remark} onChange={(e) => setF({ ...f, remark: e.target.value })} error={error} />
        </div>
      </Modal>
    </Card>
  )
}

const fmt = (d: string) => { try { return format(parseISO(d), 'EEE, dd MMM yyyy') } catch { return d } }
const tone = { Holiday: 'danger', Exam: 'warning', Event: 'neutral' } as const

export function CalendarTab() {
  const toast = useToast()
  const { records, create, remove } = useCalendar()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState<{ title: string; date: string; type: CalendarEvent['type'] }>({ title: '', date: '', type: 'Holiday' })
  const [error, setError] = useState('')
  const rows = [...records].sort((a, b) => a.date.localeCompare(b.date))
  const columns: Column<CalendarEvent>[] = [
    { key: 'd', header: 'Date', sortValue: (e) => e.date, render: (e) => fmt(e.date) },
    { key: 't', header: 'Title', sortValue: (e) => e.title, render: (e) => <span className="font-semibold">{e.title}</span> },
    { key: 'ty', header: 'Type', render: (e) => <StatusBadge tone={tone[e.type]}>{e.type}</StatusBadge> },
    { key: 'a', header: '', className: 'w-16 text-right', render: (e) => <Button size="icon" variant="ghost" aria-label={`Delete ${e.title}`} onClick={() => remove.mutate([e.id], { onSuccess: () => toast.success('Removed from calendar') })}><Trash2 className="size-4 text-danger-ink" /></Button> },
  ]
  const add = () => {
    if (f.title.trim().length < 3) return setError('Enter a title of at least 3 characters.')
    if (!f.date) return setError('Choose a date.')
    create.mutate({ ...f, title: f.title.trim() }, { onSuccess: () => toast.success(`${f.type} added`) })
    setOpen(false); setF({ title: '', date: '', type: 'Holiday' }); setError('')
  }
  return (
    <Card>
      <Toolbar><p className="mr-auto text-sm text-muted">School holidays and events. Holiday dates are sample entries, so confirm them before use.</p><Button onClick={() => { setError(''); setOpen(true) }}><Plus className="size-4" /> Add to calendar</Button></Toolbar>
      <DataTable caption="Academic calendar" rows={rows} columns={columns} />
      <Modal open={open} onClose={() => setOpen(false)} size="sm" title="Add to calendar" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={add}>Add</Button></>}>
        <div className="space-y-4">
          <FormField label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <DatePicker label="Date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} error={error} />
          <SelectField label="Type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as CalendarEvent['type'] })} options={['Holiday', 'Exam', 'Event'].map((t) => ({ value: t, label: t }))} />
        </div>
      </Modal>
    </Card>
  )
}
