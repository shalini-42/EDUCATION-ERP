import { useMemo, useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { BookCheck, BookPlus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { StatCard } from '@/components/common/StatCard'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { AlertTriangle, BookOpen, Library as LibIcon, Users } from 'lucide-react'
import { downloadCsv } from '@/lib/csv'
import { fineFor, daysOverdue, issueStatus, LOAN_DAYS, todayIso, FINE_PER_DAY } from '@/lib/library'
import { formatINR } from '@/lib/utils'
import { useIssues } from '@/hooks/useSchoolData'
import type { BookIssue } from '@/types/school'
import { useLibrary } from './useLibrary'

const fmt = (d: string) => format(parseISO(d), 'dd MMM yyyy')
const tone = { Issued: 'neutral', Overdue: 'danger', Returned: 'success' } as const

export function IssueTab() {
  const toast = useToast()
  const lib = useLibrary()
  const { create, update } = useIssues()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ memberType: 'Student' as 'Student' | 'Staff', memberId: '', bookId: '', due: '' })
  const [error, setError] = useState('')
  const rows = useMemo(() => lib.issues.filter((i) => (!status || issueStatus(i) === status) && (!q || `${lib.bookTitle(i.bookId)} ${lib.memberName(i)}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.issuedOn.localeCompare(a.issuedOn)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lib.issues, lib.books, lib.students, lib.staff, q, status])
  const members = f.memberType === 'Student' ? lib.students.filter((s) => s.status === 'Active').map((s) => ({ value: s.id, label: s.name })) : lib.staff.filter((s) => s.status !== 'Resigned').map((s) => ({ value: s.id, label: s.name }))
  const openIssue = () => { setF({ memberType: 'Student', memberId: '', bookId: '', due: format(addDays(new Date(), LOAN_DAYS), 'yyyy-MM-dd') }); setError(''); setOpen(true) }
  const save = () => {
    if (!f.memberId) return setError('Choose who is borrowing the book.')
    if (!f.bookId) return setError('Choose a book.')
    if ((lib.available.get(f.bookId) ?? 0) < 1) return setError('No copies of this book are available.')
    if (!f.due || f.due < todayIso()) return setError('The due date cannot be in the past.')
    const limit = f.memberType === 'Student' ? 2 : 4
    if (lib.issues.filter((i) => i.memberId === f.memberId && i.memberType === f.memberType && !i.returnedOn).length >= limit) return setError(`${f.memberType === 'Student' ? 'Students' : 'Staff'} can borrow at most ${limit} books at a time.`)
    create.mutate({ bookId: f.bookId, memberType: f.memberType, memberId: f.memberId, issuedOn: todayIso(), dueDate: f.due, fine: 0 }, { onSuccess: () => toast.success('Book issued') }); setOpen(false)
  }
  const giveBack = (i: BookIssue) => { const fine = fineFor(i); update.mutate({ id: i.id, patch: { returnedOn: todayIso(), fine } }, { onSuccess: () => toast.success(fine ? `Returned. Fine due: ${formatINR(fine)}` : 'Book returned') }) }
  const columns: Column<BookIssue>[] = [
    { key: 'b', header: 'Book', sortValue: (i) => lib.bookTitle(i.bookId), render: (i) => <div><p className="font-semibold">{lib.bookTitle(i.bookId)}</p><p className="text-xs text-muted">{lib.memberName(i)} · {i.memberType}</p></div> },
    { key: 'i', header: 'Issued', sortValue: (i) => i.issuedOn, render: (i) => fmt(i.issuedOn) },
    { key: 'd', header: 'Due', sortValue: (i) => i.dueDate, render: (i) => fmt(i.dueDate) },
    { key: 's', header: 'Status', sortValue: (i) => issueStatus(i), render: (i) => <StatusBadge tone={tone[issueStatus(i)]}>{issueStatus(i)}</StatusBadge> },
    { key: 'a', header: '', className: 'text-right', render: (i) => !i.returnedOn ? <Button size="sm" variant="secondary" onClick={() => giveBack(i)}><BookCheck className="size-4" /> Return</Button> : i.fine ? <span className="text-xs text-muted">Fine {formatINR(i.fine)}</span> : null },
  ]
  return (
    <Card>
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Search book or member" />
        <FilterDropdown label="Status" value={status} onChange={setStatus} options={['Issued', 'Overdue', 'Returned'].map((s) => ({ value: s, label: s }))} />
        <Button className="ml-auto" onClick={openIssue}><BookPlus className="size-4" /> Issue book</Button>
      </Toolbar>
      <DataTable caption="Book issues and returns" rows={rows} columns={columns} emptyTitle="No records found" />
      <Modal open={open} onClose={() => setOpen(false)} size="md" title="Issue book" description={`Loans are ${LOAN_DAYS} days. Fine is ${formatINR(FINE_PER_DAY)} per day when overdue.`} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Issue</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Borrower type" value={f.memberType} onChange={(e) => setF({ ...f, memberType: e.target.value as 'Student' | 'Staff', memberId: '' })} options={[{ value: 'Student', label: 'Student' }, { value: 'Staff', label: 'Staff' }]} />
          <SelectField label="Borrower" placeholder="Choose" value={f.memberId} onChange={(e) => setF({ ...f, memberId: e.target.value })} options={members} />
          <SelectField label="Book" placeholder="Choose available book" value={f.bookId} onChange={(e) => setF({ ...f, bookId: e.target.value })} options={lib.books.filter((b) => (lib.available.get(b.id) ?? 0) > 0).map((b) => ({ value: b.id, label: `${b.title} (${lib.available.get(b.id)} left)` }))} />
          <DatePicker label="Due date" value={f.due} min={todayIso()} onChange={(e) => setF({ ...f, due: e.target.value })} />
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{error}</p>}
      </Modal>
    </Card>
  )
}

export function OverdueTab() {
  const lib = useLibrary()
  const rows = lib.issues.filter((i) => issueStatus(i) === 'Overdue').sort((a, b) => daysOverdue(b) - daysOverdue(a))
  const columns: Column<BookIssue>[] = [
    { key: 'b', header: 'Book', sortValue: (i) => lib.bookTitle(i.bookId), render: (i) => <div><p className="font-semibold">{lib.bookTitle(i.bookId)}</p><p className="text-xs text-muted">{lib.memberName(i)} · {i.memberType}</p></div> },
    { key: 'd', header: 'Due', render: (i) => fmt(i.dueDate) },
    { key: 'o', header: 'Days overdue', sortValue: (i) => daysOverdue(i), render: (i) => <span className="font-semibold text-danger-ink">{daysOverdue(i)}</span> },
    { key: 'f', header: 'Fine so far', sortValue: (i) => fineFor(i), render: (i) => formatINR(fineFor(i)) },
  ]
  return (
    <Card>
      <Toolbar><p className="mr-auto text-sm text-muted">{rows.length} overdue · fine so far {formatINR(rows.reduce((n, i) => n + fineFor(i), 0))}</p><ExportButton disabled={!rows.length} onClick={() => downloadCsv('overdue-books.csv', rows.map((i) => ({ Book: lib.bookTitle(i.bookId), Borrower: lib.memberName(i), Type: i.memberType, Due: i.dueDate, 'Days overdue': daysOverdue(i), Fine: fineFor(i) })))} /></Toolbar>
      <DataTable caption="Overdue books" rows={rows} columns={columns} emptyTitle="Nothing overdue" emptyDescription="Every issued book is within its due date." />
    </Card>
  )
}

export function MemberRecordsTab() {
  const lib = useLibrary()
  const [id, setId] = useState('')
  const student = lib.students.find((s) => s.id === id) ?? lib.students[0]
  const rows = lib.issues.filter((i) => i.memberType === 'Student' && i.memberId === student?.id).sort((a, b) => b.issuedOn.localeCompare(a.issuedOn))
  const columns: Column<BookIssue>[] = [
    { key: 'b', header: 'Book', render: (i) => <span className="font-semibold">{lib.bookTitle(i.bookId)}</span> },
    { key: 'i', header: 'Issued', render: (i) => fmt(i.issuedOn) },
    { key: 'r', header: 'Returned', render: (i) => (i.returnedOn ? fmt(i.returnedOn) : '—') },
    { key: 's', header: 'Status', render: (i) => <StatusBadge tone={tone[issueStatus(i)]}>{issueStatus(i)}</StatusBadge> },
  ]
  return (
    <div className="space-y-4">
      <div className="w-72"><SelectField label="Student" value={student?.id ?? ''} onChange={(e) => setId(e.target.value)} options={lib.students.map((s) => ({ value: s.id, label: s.name }))} /></div>
      <Card><DataTable caption="Student book records" rows={rows} columns={columns} emptyTitle="No books borrowed" emptyDescription="This student has no library history." /></Card>
    </div>
  )
}

export function LibraryReportsTab() {
  const lib = useLibrary()
  const active = lib.issues.filter((i) => !i.returnedOn)
  const top = useMemo(() => { const m = new Map<string, number>(); lib.issues.forEach((i) => m.set(i.bookId, (m.get(i.bookId) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => ({ title: lib.bookTitle(id).slice(0, 22), loans: n })) }, [lib.issues, lib.books]) // eslint-disable-line react-hooks/exhaustive-deps
  const byCat = lib.categories.map((c) => ({ id: c.id, name: c.name, titles: lib.books.filter((b) => b.categoryId === c.id).length, copies: lib.books.filter((b) => b.categoryId === c.id).reduce((n, b) => n + b.copies, 0) }))
  return (
    <div className="space-y-4">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Titles" value={String(lib.books.length)} icon={LibIcon} hint={`${lib.books.reduce((n, b) => n + b.copies, 0)} copies`} />
        <StatCard label="On loan" value={String(active.length)} icon={BookOpen} />
        <StatCard label="Overdue" value={String(lib.issues.filter((i) => issueStatus(i) === 'Overdue').length)} icon={AlertTriangle} />
        <StatCard label="Active borrowers" value={String(new Set(active.map((i) => `${i.memberType}${i.memberId}`)).size)} icon={Users} />
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card tone="accent" className="p-5"><h2 className="font-bold">Most borrowed titles</h2>
          <ResponsiveContainer width="100%" height={240}><BarChart data={top} layout="vertical" margin={{ left: 20, right: 8 }}><CartesianGrid horizontal={false} stroke="#E5EAF3" strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 12 }} /><YAxis type="category" dataKey="title" width={130} tickLine={false} axisLine={false} tick={{ fill: '#5B6B82', fontSize: 11 }} /><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5EAF3', fontSize: 12 }} /><Bar dataKey="loans" name="Loans" fill="#315EFB" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></Card>
        <Card tone="accent" className="p-5"><h2 className="font-bold">Collection by category</h2>
          <table className="mt-3 w-full text-sm"><caption className="sr-only">Collection by category</caption><thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-2">Category</th><th scope="col">Titles</th><th scope="col">Copies</th></tr></thead><tbody className="divide-y divide-line">{byCat.map((c) => <tr key={c.id}><td className="py-2.5 font-semibold">{c.name}</td><td>{c.titles}</td><td>{c.copies}</td></tr>)}</tbody></table></Card>
      </div>
    </div>
  )
}
