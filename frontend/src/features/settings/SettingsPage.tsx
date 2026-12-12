import { SettingsSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useState } from 'react'
import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Tabs, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { ImageUploader } from '@/components/forms/Uploaders'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { GradingTab } from '@/features/academics/GradingCalendarTabs'
import { navByRole } from '@/lib/navigation'
import { NOTIFICATION_EVENTS } from '@/mocks/platform'
import { roleLabels } from '@/mocks/users'
import { useClasses, useSchoolSettings, useUsers, useYears } from '@/hooks/useSchoolData'
import type { Role } from '@/types/roles'
import type { SchoolSettings, UserAccount } from '@/types/school'
import { Link } from 'react-router-dom'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function useSave() {
  const toast = useToast()
  const { settings, update } = useSchoolSettings()
  return { settings, save: (patch: Partial<SchoolSettings>, message = 'Settings saved') => update.mutate({ id: settings.id, patch }, { onSuccess: () => toast.success(message) }) }
}

function ProfileTab() {
  const { settings, save } = useSave()
  const [f, setF] = useState({ name: '', tagline: '', board: '', affiliationNo: '', established: '', address: '', city: '', state: '', pincode: '', phone: '', email: '', website: '' })
  const [logo, setLogo] = useState<string | undefined>()
  const [error, setError] = useState('')
  useEffect(() => { const { id: _i, logo: l, ...rest } = settings; void _i; setLogo(l); setF({ name: rest.name, tagline: rest.tagline, board: rest.board, affiliationNo: rest.affiliationNo, established: rest.established, address: rest.address, city: rest.city, state: rest.state, pincode: rest.pincode, phone: rest.phone, email: rest.email, website: rest.website }) }, [settings])
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const submit = () => {
    if (f.name.trim().length < 3) return setError('Enter the school name.')
    if (!/^\d{6}$/.test(f.pincode)) return setError('PIN code must be 6 digits.')
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setError('Phone must be a 10-digit Indian mobile number.')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setError('Enter a valid email address.')
    if (f.website && !/^https?:\/\/\S+\.\S+/.test(f.website)) return setError('Website must start with http:// or https://.')
    if (!/^\d{4}$/.test(f.established) || Number(f.established) > new Date().getFullYear()) return setError('Established year must be a 4-digit year, not in the future.')
    setError(''); save({ ...f, name: f.name.trim(), logo }, 'School profile saved')
  }
  return (
    <Card tone="accent" className="max-w-4xl space-y-5 p-6">
      <ImageUploader value={logo} onChange={setLogo} label="School logo" />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="School name" value={f.name} onChange={set('name')} /><FormField label="Tagline" value={f.tagline} onChange={set('tagline')} />
        <SelectField label="Board" value={f.board} onChange={set('board')} options={['CBSE', 'ICSE', 'State Board'].map((b) => ({ value: b, label: b }))} /><FormField label="Affiliation number" value={f.affiliationNo} onChange={set('affiliationNo')} />
        <FormField label="Year established" inputMode="numeric" value={f.established} onChange={set('established')} /><span />
      </div>
      <TextareaField label="Address" value={f.address} onChange={set('address')} />
      <div className="grid gap-4 sm:grid-cols-3"><FormField label="City" value={f.city} onChange={set('city')} /><FormField label="State" value={f.state} onChange={set('state')} /><FormField label="PIN code" inputMode="numeric" value={f.pincode} onChange={set('pincode')} /></div>
      <div className="grid gap-4 sm:grid-cols-3"><FormField label="Phone" inputMode="tel" value={f.phone} onChange={set('phone')} /><FormField label="Email" type="email" value={f.email} onChange={set('email')} /><FormField label="Website" value={f.website} onChange={set('website')} /></div>
      {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
      <div className="flex justify-end"><Button onClick={submit}>Save profile</Button></div>
    </Card>
  )
}

function AcademicTab() {
  const { settings, save } = useSave()
  const { records: years } = useYears()
  const [f, setF] = useState({ startTime: '', endTime: '', days: [] as string[], t1s: '', t1e: '', t2s: '', t2e: '' })
  const [error, setError] = useState('')
  useEffect(() => setF({ startTime: settings.startTime, endTime: settings.endTime, days: settings.workingDays, t1s: settings.term1Start, t1e: settings.term1End, t2s: settings.term2Start, t2e: settings.term2End }), [settings])
  const submit = () => {
    if (!f.startTime || !f.endTime || f.endTime <= f.startTime) return setError('School end time must be after the start time.')
    if (f.days.length < 5) return setError('Choose at least 5 working days.')
    if (!f.t1s || !f.t1e || !f.t2s || !f.t2e || f.t1e <= f.t1s || f.t2e <= f.t2s || f.t2s <= f.t1e) return setError('Term dates must be in order: Term 1 ends before Term 2 starts, and each term ends after it starts.')
    setError(''); save({ startTime: f.startTime, endTime: f.endTime, workingDays: f.days, term1Start: f.t1s, term1End: f.t1e, term2Start: f.t2s, term2End: f.t2e }, 'Academic settings saved')
  }
  const current = years.find((y) => y.current)
  return (
    <Card tone="accent" className="max-w-3xl space-y-5 p-6">
      <p className="text-sm">Current academic year: <b>{current?.label ?? 'not set'}</b>. <Link to="/academics" className="font-semibold text-royal-ink hover:underline">Manage academic years</Link></p>
      <div className="grid gap-4 sm:grid-cols-2"><FormField label="School starts" type="time" value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} /><FormField label="School ends" type="time" value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} /></div>
      <fieldset><legend className="mb-2 text-sm font-semibold">Working days</legend><div className="flex flex-wrap gap-2">{DAYS.map((d) => { const on = f.days.includes(d); return <label key={d} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-royal-bright/20 ${on ? 'border-royal bg-sky-soft text-royal-ink' : 'border-line text-muted'}`}><input type="checkbox" className="sr-only" checked={on} onChange={() => setF({ ...f, days: on ? f.days.filter((x) => x !== d) : [...f.days, d] })} />{d}</label> })}</div></fieldset>
      <div className="grid gap-4 sm:grid-cols-4"><FormField label="Term 1 starts" type="date" value={f.t1s} onChange={(e) => setF({ ...f, t1s: e.target.value })} /><FormField label="Term 1 ends" type="date" value={f.t1e} onChange={(e) => setF({ ...f, t1e: e.target.value })} /><FormField label="Term 2 starts" type="date" value={f.t2s} onChange={(e) => setF({ ...f, t2s: e.target.value })} /><FormField label="Term 2 ends" type="date" value={f.t2e} onChange={(e) => setF({ ...f, t2e: e.target.value })} /></div>
      {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
      <div className="flex justify-end"><Button onClick={submit}>Save academic settings</Button></div>
    </Card>
  )
}

function ClassesTab() {
  const toast = useToast()
  const { settings, save } = useSave()
  const { records: classes, update } = useClasses()
  const [cap, setCap] = useState('')
  const [error, setError] = useState('')
  useEffect(() => setCap(String(settings.defaultSectionCapacity)), [settings])
  const valid = () => { if (!/^\d+$/.test(cap) || Number(cap) < 10 || Number(cap) > 100) { setError('Capacity must be a whole number from 10 to 100.'); return false } setError(''); return true }
  return (
    <Card tone="accent" className="max-w-2xl space-y-5 p-6">
      <FormField label="Default seats per section" inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value)} error={error} />
      <p className="text-sm text-muted">New sections created in Classes & Sections use this capacity. You have {classes.length} classes and {classes.reduce((n, c) => n + c.sections.length, 0)} sections.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={() => { if (!valid()) return; classes.forEach((c) => update.mutate({ id: c.id, patch: { sections: c.sections.map((s) => ({ ...s, capacity: Number(cap) })) } })); toast.success(`All sections now have ${cap} seats`) }}>Apply to all existing sections</Button>
        <Button onClick={() => valid() && save({ defaultSectionCapacity: Number(cap) }, 'Class settings saved')}>Save default</Button>
      </div>
    </Card>
  )
}

function NotificationsTab() {
  const { settings, save } = useSave()
  const [prefs, setPrefs] = useState(settings.notifications)
  useEffect(() => setPrefs(settings.notifications), [settings])
  const toggle = (k: string, ch: 'email' | 'sms' | 'push') => setPrefs({ ...prefs, [k]: { ...prefs[k], [ch]: !prefs[k][ch] } })
  return (
    <Card tone="accent" className="max-w-3xl p-6">
      <p role="note" className="mb-4 rounded-xl bg-warning/15 px-4 py-2.5 text-sm font-medium text-warning-ink">Preferences are saved, but this demo does not send email, SMS or push notifications.</p>
      <table className="w-full text-sm"><caption className="sr-only">Notification preferences</caption><thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-2">Event</th><th scope="col">Email</th><th scope="col">SMS</th><th scope="col">Push</th></tr></thead>
        <tbody className="divide-y divide-line">{NOTIFICATION_EVENTS.map(([k, label]) => <tr key={k}><th scope="row" className="py-3 text-left font-semibold">{label}</th>{(['email', 'sms', 'push'] as const).map((ch) => <td key={ch}><input type="checkbox" aria-label={`${label} by ${ch}`} className="size-4 accent-royal" checked={!!prefs[k]?.[ch]} onChange={() => toggle(k, ch)} /></td>)}</tr>)}</tbody></table>
      <div className="mt-4 flex justify-end"><Button onClick={() => save({ notifications: prefs }, 'Notification preferences saved')}>Save preferences</Button></div>
    </Card>
  )
}

function UsersTab() {
  const toast = useToast()
  const { records, create, update, remove } = useUsers()
  const [editing, setEditing] = useState<UserAccount | 'new' | null>(null)
  const [f, setF] = useState({ name: '', email: '', role: 'teacher' as Role, status: 'Active' as UserAccount['status'] })
  const [error, setError] = useState('')
  const [del, setDel] = useState<UserAccount | null>(null)
  const [view, setView] = useState<Role | ''>('')
  useEffect(() => { if (editing) { const u = editing === 'new' ? null : editing; setF({ name: u?.name ?? '', email: u?.email ?? '', role: u?.role ?? 'teacher', status: u?.status ?? 'Active' }); setError('') } }, [editing])
  const save = () => {
    if (f.name.trim().length < 2) return setError('Enter the name.')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setError('Enter a valid email address.')
    if (records.some((u) => u.email.toLowerCase() === f.email.toLowerCase() && (editing === 'new' || u.id !== (editing as UserAccount).id))) return setError('Another account already uses this email.')
    const data = { name: f.name.trim(), email: f.email.trim(), role: f.role, status: f.status }
    if (editing === 'new') create.mutate(data, { onSuccess: () => toast.success('User added') }); else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('User updated') })
    setEditing(null)
  }
  const columns: Column<UserAccount>[] = [
    { key: 'n', header: 'User', sortValue: (u) => u.name, render: (u) => <div><p className="font-semibold">{u.name}</p><p className="text-xs text-muted">{u.email}</p></div> },
    { key: 'r', header: 'Role', sortValue: (u) => u.role, render: (u) => roleLabels[u.role] },
    { key: 's', header: 'Status', render: (u) => <StatusBadge tone={u.status === 'Active' ? 'success' : 'danger'}>{u.status}</StatusBadge> },
    { key: 'a', header: '', className: 'w-24 text-right', render: (u) => <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${u.name}`} onClick={() => setEditing(u)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${u.name}`} onClick={() => setDel(u)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  const access = view ? navByRole[view].flatMap((g) => g.items).filter((i) => i.to) : []
  return (
    <div className="space-y-4">
      <p role="note" className="rounded-xl bg-warning/15 px-4 py-2.5 text-sm font-medium text-warning-ink">Demo accounts. Changing these records does not change who can sign in to the demo, and passwords are not stored.</p>
      <Card><Toolbar><h2 className="mr-auto font-bold">Users</h2><Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add user</Button></Toolbar><DataTable caption="User accounts" rows={records} columns={columns} pageSize={10} /></Card>
      <Card tone="accent" className="p-5"><h2 className="font-bold">What each role can open</h2>
        <div className="mt-3 max-w-xs"><SelectField label="Role" placeholder="Choose a role" value={view} onChange={(e) => setView(e.target.value as Role | '')} options={(Object.keys(roleLabels) as Role[]).map((r) => ({ value: r, label: roleLabels[r] }))} /></div>
        {view && <ul className="mt-3 flex flex-wrap gap-2">{access.map((i) => <StatusBadge key={i.label}>{i.label}</StatusBadge>)}</ul>}</Card>
      <Modal open={!!editing} onClose={() => setEditing(null)} size="sm" title={editing === 'new' ? 'Add user' : 'Edit user'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <div className="space-y-4"><FormField label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><FormField label="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /><SelectField label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} options={(Object.keys(roleLabels) as Role[]).map((r) => ({ value: r, label: roleLabels[r] }))} /><SelectField label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as UserAccount['status'] })} options={[{ value: 'Active', label: 'Active' }, { value: 'Disabled', label: 'Disabled' }]} />{error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}</div>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete user?" message={`${del?.name} is removed from this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('User deleted') }); setDel(null) }} />
    </div>
  )
}

function GeneralTab() {
  const { settings, save } = useSave()
  const [confirm, setConfirm] = useState(false)
  const resetAll = () => { Object.keys(localStorage).filter((k) => k.startsWith('educore.demo.') && k !== 'educore.demo.role').forEach((k) => localStorage.removeItem(k)); window.location.reload() }
  return (
    <div className="max-w-2xl space-y-4">
      <Card tone="accent" className="space-y-4 p-6">
        <SelectField label="Date format" value={settings.dateFormat} onChange={(e) => save({ dateFormat: e.target.value as SchoolSettings['dateFormat'] }, 'Date format saved')} options={[{ value: 'dd MMM yyyy', label: '05 Dec 2026' }, { value: 'dd/MM/yyyy', label: '05/12/2026' }]} />
        <dl className="grid gap-3 text-sm sm:grid-cols-3">{[['Language', 'English'], ['Currency', 'Indian Rupee (₹)'], ['Time zone', 'India Standard Time']].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        <p className="text-xs text-muted">The date format is saved as a preference. Most screens still show dates like 05 Dec 2026.</p>
      </Card>
      <Card tone="accent" className="p-6"><h2 className="font-bold">Reset demo data</h2><p className="mt-1 text-sm text-muted">Clears everything saved in this browser (students, fees, settings and so on) and restores the original sample data. You stay signed in.</p><Button variant="danger" className="mt-4" onClick={() => setConfirm(true)}><RotateCcw className="size-4" /> Reset demo data</Button></Card>
      <ConfirmDialog open={confirm} title="Reset all demo data?" message="Every change you made in this demo is lost. This cannot be undone." confirmLabel="Reset" onCancel={() => setConfirm(false)} onConfirm={resetAll} />
    </div>
  )
}

export function SettingsPage() {
  const [tab, setTab] = useState('profile')
  return (
    <>
      <PageHeader title="Settings" description="School profile, academic setup, notifications, users and preferences." />
      <SettingsSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'profile', label: 'School profile' }, { value: 'academic', label: 'Academic' }, { value: 'classes', label: 'Classes' }, { value: 'grading', label: 'Grading' }, { value: 'notifications', label: 'Notifications' }, { value: 'users', label: 'Users and roles' }, { value: 'general', label: 'General' }]} />
      {tab === 'profile' && <ProfileTab />}{tab === 'academic' && <AcademicTab />}{tab === 'classes' && <ClassesTab />}{tab === 'grading' && <GradingTab />}{tab === 'notifications' && <NotificationsTab />}{tab === 'users' && <UsersTab />}{tab === 'general' && <GeneralTab />}
    </>
  )
}
