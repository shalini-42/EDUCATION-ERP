import { CommunicationSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarDays, Megaphone, Pencil, Pin, Plus, Send, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterDropdown, SearchInput, Tabs, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { useAuth } from '@/features/auth/AuthContext'
import { canPost, visibleTo } from '@/lib/communication'
import { useAnnouncements, useClassLookup, useLearner, useMessages, useParents, useStaff, useStudents } from '@/hooks/useSchoolData'
import type { Announcement, AnnouncementKind, Audience } from '@/types/school'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }
const todayIso = () => format(new Date(), 'yyyy-MM-dd')
const kindTone = { Announcement: 'neutral', Notice: 'warning', Circular: 'neutral', Event: 'success' } as const
const audiences: Audience[] = ['All', 'Parents', 'Teachers', 'Students']

function Board({ kinds, emptyTitle }: { kinds: AnnouncementKind[]; emptyTitle: string }) {
  const toast = useToast()
  const { user } = useAuth()
  const { records, create, update, remove } = useAnnouncements()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [editing, setEditing] = useState<Announcement | 'new' | null>(null)
  const [f, setF] = useState({ title: '', body: '', kind: kinds[0] as AnnouncementKind, audience: 'All' as Audience, eventDate: '', pinned: false })
  const [error, setError] = useState('')
  const [del, setDel] = useState<Announcement | null>(null)
  const role = user!.role
  const post = canPost(role)
  useEffect(() => { if (editing) { const a = editing === 'new' ? null : editing; setF({ title: a?.title ?? '', body: a?.body ?? '', kind: a?.kind ?? kinds[0], audience: a?.audience ?? 'All', eventDate: a?.eventDate ?? '', pinned: a?.pinned ?? false }); setError('') } }, [editing, kinds])
  const rows = useMemo(() => visibleTo(records, role).filter((a) => kinds.includes(a.kind) && (!kind || a.kind === kind) && (!q || `${a.title} ${a.body}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => kinds.includes('Event') && kinds.length === 1 ? (a.eventDate ?? '').localeCompare(b.eventDate ?? '') : Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)), [records, role, kinds, kind, q])
  const save = () => {
    if (f.title.trim().length < 3) return setError('Enter a title of at least 3 characters.')
    if (f.body.trim().length < 5) return setError('Write the message.')
    if (f.kind === 'Event' && !f.eventDate) return setError('Choose the event date.')
    const data = { title: f.title.trim(), body: f.body.trim(), kind: f.kind, audience: f.audience, eventDate: f.kind === 'Event' ? f.eventDate : undefined, pinned: f.pinned }
    if (editing === 'new') create.mutate({ ...data, date: todayIso(), author: user!.name }, { onSuccess: () => toast.success(`${f.kind} published`) }); else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('Updated') })
    setEditing(null)
  }
  return (
    <div className="space-y-4">
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Search" />
        {kinds.length > 1 && <FilterDropdown label="Type" value={kind} onChange={setKind} options={kinds.map((k) => ({ value: k, label: k }))} />}
        {post && <Button className="ml-auto" onClick={() => setEditing('new')}><Plus className="size-4" /> {kinds.includes('Event') && kinds.length === 1 ? 'Add event' : 'New announcement'}</Button>}
      </Toolbar>
      {rows.length === 0 ? <Card><EmptyState icon={Megaphone} title={emptyTitle} description="Nothing has been posted for you yet." /></Card> : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((a) => (
            <li key={a.id}><Card tone="accent" className="h-full p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2">{a.pinned && <Pin aria-label="Pinned" className="size-4 text-royal-ink" />}<StatusBadge tone={kindTone[a.kind]}>{a.kind}</StatusBadge><StatusBadge>For {a.audience.toLowerCase()}</StatusBadge></div><h2 className="mt-2 font-bold text-ink">{a.title}</h2></div>
                {post && <div className="flex shrink-0 gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${a.title}`} onClick={() => setEditing(a)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${a.title}`} onClick={() => setDel(a)}><Trash2 className="size-4 text-danger-ink" /></Button></div>}
              </div>
              <p className="mt-2 text-sm text-ink/80">{a.body}</p>
              <p className="mt-3 flex items-center gap-3 text-xs text-muted">{a.eventDate && <span className="inline-flex items-center gap-1 font-semibold text-royal-ink"><CalendarDays className="size-3.5" />{fmt(a.eventDate)}</span>}<span>Posted {fmt(a.date)} by {a.author}</span></p>
            </Card></li>
          ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title={editing === 'new' ? 'New announcement' : 'Edit announcement'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Publish</Button></>}>
        <div className="space-y-4">
          <FormField label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2"><SelectField label="Type" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as AnnouncementKind })} options={['Announcement', 'Notice', 'Circular', 'Event'].map((k) => ({ value: k, label: k }))} /><SelectField label="Audience" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as Audience })} options={audiences.map((a) => ({ value: a, label: a }))} /></div>
          {f.kind === 'Event' && <DatePicker label="Event date" value={f.eventDate} onChange={(e) => setF({ ...f, eventDate: e.target.value })} />}
          <TextareaField label="Message" rows={4} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-royal" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} />Pin to the top</label>
          <p className="text-xs text-muted">Demo only: this is shown in the app. No SMS, email or push notification is sent.</p>
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete this post?" message={`“${del?.title}” is removed for everyone in this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Post deleted') }); setDel(null) }} />
    </div>
  )
}

function Messages() {
  const toast = useToast()
  const { user } = useAuth()
  const { student } = useLearner()
  const { records, create } = useMessages()
  const { records: parents } = useParents(); const { records: staff } = useStaff(); const { records: students } = useStudents()
  const { classes } = useClassLookup()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ group: 'Parents' as 'Parents' | 'Teachers' | 'Students', target: 'all', subject: '', body: '' })
  const [error, setError] = useState('')
  const post = canPost(user!.role)
  const inbox = user!.role === 'parent' ? records.filter((m) => student && student.parentIds.some((p) => m.recipientIds.includes(p))) : records
  const targets = f.group === 'Teachers' ? [{ value: 'all', label: 'All teachers' }, ...staff.filter((s) => s.department === 'Teaching').map((s) => ({ value: s.id, label: s.name }))] : [{ value: 'all', label: f.group === 'Parents' ? 'All parents' : 'All students' }, ...classes.filter((c) => students.some((s) => s.classId === c.id)).map((c) => ({ value: c.id, label: `${f.group === 'Parents' ? 'Parents' : 'Students'} of ${c.name}` }))]
  const send = () => {
    if (f.subject.trim().length < 3 || f.body.trim().length < 5) return setError('Add a subject and a message.')
    let ids: string[] = []; let label = targets.find((t) => t.value === f.target)?.label ?? ''
    if (f.group === 'Teachers') ids = f.target === 'all' ? staff.filter((s) => s.department === 'Teaching').map((s) => s.id) : [f.target]
    else if (f.group === 'Students') ids = students.filter((s) => f.target === 'all' || s.classId === f.target).map((s) => s.id)
    else ids = [...new Set(students.filter((s) => f.target === 'all' || s.classId === f.target).flatMap((s) => s.parentIds))].filter((id) => parents.some((p) => p.id === id))
    if (ids.length === 0) return setError('No recipients found for that selection.')
    create.mutate({ subject: f.subject.trim(), body: f.body.trim(), toGroup: f.group, toLabel: label, recipientIds: ids, sentAt: todayIso(), author: user!.name }, { onSuccess: () => toast.success(`Message logged for ${ids.length} recipient(s). Demo only: nothing was delivered.`) })
    setOpen(false)
  }
  return (
    <div className="space-y-4">
      {post && <Toolbar><p className="mr-auto text-sm text-muted">Messages to parents, teachers and students. Demo only: they are logged here, not delivered.</p><Button onClick={() => { setF({ group: 'Parents', target: 'all', subject: '', body: '' }); setError(''); setOpen(true) }}><Send className="size-4" /> Compose message</Button></Toolbar>}
      {inbox.length === 0 ? <Card><EmptyState icon={Send} title="No messages" description="Messages sent to you will appear here." /></Card> : (
        <ul className="space-y-3">{[...inbox].sort((a, b) => b.sentAt.localeCompare(a.sentAt)).map((m) => <li key={m.id}><Card tone="accent" className="p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">{m.subject}</h2><StatusBadge>To {m.toLabel} ({m.recipientIds.length})</StatusBadge></div><p className="mt-2 text-sm text-ink/80">{m.body}</p><p className="mt-2 text-xs text-muted">{fmt(m.sentAt)} · {m.author}</p></Card></li>)}</ul>
      )}
      <Modal open={open} onClose={() => setOpen(false)} size="md" title="Compose message" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={send}><Send className="size-4" /> Send (demo)</Button></>}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><SelectField label="Send to" value={f.group} onChange={(e) => setF({ ...f, group: e.target.value as typeof f.group, target: 'all' })} options={['Parents', 'Teachers', 'Students'].map((g) => ({ value: g, label: g }))} /><SelectField label="Recipients" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} options={targets} /></div>
          <FormField label="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
          <TextareaField label="Message" rows={4} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}

export function CommunicationPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('notices')
  const tabs = [{ value: 'notices', label: 'Announcements and circulars' }, { value: 'events', label: 'Events' }, ...(user!.role !== 'student' ? [{ value: 'messages', label: user!.role === 'parent' ? 'Messages for me' : 'Messages' }] : [])]
  return (
    <>
      <PageHeader title={user!.role === 'parent' || user!.role === 'student' ? 'Announcements' : 'Communication'} description="School announcements, notices, circulars, events and messages." />
      <CommunicationSummary />
      <Tabs value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'notices' && <Board kinds={['Announcement', 'Notice', 'Circular']} emptyTitle="No announcements" />}
      {tab === 'events' && <Board kinds={['Event']} emptyTitle="No events" />}
      {tab === 'messages' && <Messages />}
    </>
  )
}
