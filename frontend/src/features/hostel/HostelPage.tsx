import { useEffect, useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { BedDouble, Building, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ExportButton, SearchInput, Tabs, Toolbar } from '@/components/common/Controls'
import { StatCard } from '@/components/common/StatCard'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { DatePicker, FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { MarkSheet } from '@/features/attendance/MarkSheet'
import { downloadCsv } from '@/lib/csv'
import { formatINR } from '@/lib/utils'
import { useClassLookup, useHostelAllocs, useHostels, useRooms, useStudents } from '@/hooks/useSchoolData'
import type { Hostel, HostelAllocation, HostelRoom } from '@/types/school'

const todayIso = () => format(new Date(), 'yyyy-MM-dd')
const whole = (v: string) => /^\d+$/.test(v)

function useHostelData() {
  const { records: hostels } = useHostels(); const { records: rooms } = useRooms(); const { records: allocs } = useHostelAllocs(); const { records: students } = useStudents()
  const occupants = (roomId: string) => allocs.filter((a) => a.roomId === roomId).length
  return { hostels, rooms, allocs, students, occupants }
}

function HostelsTab() {
  const toast = useToast()
  const h = useHostelData()
  const { create, update, remove } = useHostels()
  const roomRepo = useRooms()
  const [hostelEdit, setHostelEdit] = useState<Hostel | 'new' | null>(null)
  const [hf, setHf] = useState({ name: '', type: 'Boys', warden: '', monthlyFee: '', messFee: '' })
  const [roomEdit, setRoomEdit] = useState<{ hostelId: string; room?: HostelRoom } | null>(null)
  const [rf, setRf] = useState({ roomNo: '', floor: '', capacity: '' })
  const [error, setError] = useState('')
  const [delHostel, setDelHostel] = useState<Hostel | null>(null)
  const [selected, setSelected] = useState('')
  const hostel = h.hostels.find((x) => x.id === selected) ?? h.hostels[0]
  useEffect(() => { if (hostelEdit) { const x = hostelEdit === 'new' ? null : hostelEdit; setHf({ name: x?.name ?? '', type: x?.type ?? 'Boys', warden: x?.warden ?? '', monthlyFee: String(x?.monthlyFee ?? ''), messFee: String(x?.messFee ?? '') }); setError('') } }, [hostelEdit])
  useEffect(() => { if (roomEdit) { const r = roomEdit.room; setRf({ roomNo: r?.roomNo ?? '', floor: String(r?.floor ?? 1), capacity: String(r?.capacity ?? 2) }); setError('') } }, [roomEdit])

  const saveHostel = () => {
    if (hf.name.trim().length < 3 || hf.warden.trim().length < 2) return setError('Enter the hostel name and warden.')
    if (!whole(hf.monthlyFee) || !whole(hf.messFee)) return setError('Fees must be whole numbers of rupees.')
    const data = { name: hf.name.trim(), type: hf.type as Hostel['type'], warden: hf.warden.trim(), monthlyFee: Number(hf.monthlyFee), messFee: Number(hf.messFee) }
    if (hostelEdit === 'new') create.mutate(data, { onSuccess: () => toast.success('Hostel added') }); else if (hostelEdit) update.mutate({ id: hostelEdit.id, patch: data }, { onSuccess: () => toast.success('Hostel updated') })
    setHostelEdit(null)
  }
  const saveRoom = () => {
    if (!roomEdit) return
    if (!rf.roomNo.trim()) return setError('Enter the room number.')
    if (!whole(rf.floor) || !whole(rf.capacity) || Number(rf.capacity) < 1 || Number(rf.capacity) > 10) return setError('Floor and beds must be whole numbers, with 1 to 10 beds.')
    if (h.rooms.some((r) => r.hostelId === roomEdit.hostelId && r.roomNo === rf.roomNo.trim() && r.id !== roomEdit.room?.id)) return setError('This hostel already has a room with that number.')
    if (roomEdit.room && Number(rf.capacity) < h.occupants(roomEdit.room.id)) return setError(`${h.occupants(roomEdit.room.id)} students live here, so beds cannot be fewer.`)
    const data = { hostelId: roomEdit.hostelId, roomNo: rf.roomNo.trim(), floor: Number(rf.floor), capacity: Number(rf.capacity) }
    if (roomEdit.room) roomRepo.update.mutate({ id: roomEdit.room.id, patch: data }, { onSuccess: () => toast.success('Room updated') }); else roomRepo.create.mutate(data, { onSuccess: () => toast.success('Room added') })
    setRoomEdit(null)
  }
  const roomRows = h.rooms.filter((r) => r.hostelId === hostel?.id)
  const columns: Column<HostelRoom>[] = [
    { key: 'n', header: 'Room', sortValue: (r) => r.roomNo, render: (r) => <span className="font-semibold">Room {r.roomNo}</span> }, { key: 'f', header: 'Floor', render: (r) => r.floor },
    { key: 'o', header: 'Occupancy', sortValue: (r) => h.occupants(r.id), render: (r) => { const n = h.occupants(r.id); return <StatusBadge tone={n >= r.capacity ? 'warning' : 'success'}>{n} of {r.capacity} beds</StatusBadge> } },
    { key: 'a', header: '', className: 'w-24 text-right', render: (r) => <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit room ${r.roomNo}`} onClick={() => setRoomEdit({ hostelId: r.hostelId, room: r })}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete room ${r.roomNo}`} onClick={() => h.occupants(r.id) > 0 ? toast.error('Students live in this room. Move them first.') : roomRepo.remove.mutate([r.id], { onSuccess: () => toast.success('Room deleted') })}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {h.hostels.map((x) => { const rs = h.rooms.filter((r) => r.hostelId === x.id); const beds = rs.reduce((n, r) => n + r.capacity, 0); const used = rs.reduce((n, r) => n + h.occupants(r.id), 0)
          return (
            <Card key={x.id} className={`p-5 ${hostel?.id === x.id ? 'ring-2 ring-royal-bright/40' : ''}`}>
              <div className="flex items-start justify-between gap-2"><button type="button" className="text-left" onClick={() => setSelected(x.id)}><h2 className="font-bold text-royal-deep">{x.name}</h2><p className="text-xs text-muted">{x.type} hostel · Warden {x.warden}</p></button><div className="flex gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${x.name}`} onClick={() => setHostelEdit(x)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${x.name}`} onClick={() => h.rooms.some((r) => r.hostelId === x.id) ? toast.error('Delete or move its rooms first.') : setDelHostel(x)}><Trash2 className="size-4 text-danger-ink" /></Button></div></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-sky-soft"><div className="h-full rounded-full bg-royal-bright" style={{ width: `${beds ? (used / beds) * 100 : 0}%` }} /></div>
              <p className="mt-1.5 text-xs text-muted">{used} of {beds} beds occupied · {rs.length} rooms · {formatINR(x.monthlyFee + x.messFee)} per month</p>
            </Card>
          ) })}
      </div>
      <Card>
        <Toolbar><h2 className="mr-auto font-bold">{hostel ? `Rooms in ${hostel.name}` : 'Rooms'}</h2><Button variant="secondary" onClick={() => setHostelEdit('new')}><Building className="size-4" /> Add hostel</Button><Button disabled={!hostel} onClick={() => hostel && setRoomEdit({ hostelId: hostel.id })}><Plus className="size-4" /> Add room</Button></Toolbar>
        <DataTable caption="Hostel rooms" rows={roomRows} columns={columns} emptyTitle="No rooms yet" />
      </Card>
      <Modal open={!!hostelEdit} onClose={() => setHostelEdit(null)} size="md" title={hostelEdit === 'new' ? 'Add hostel' : 'Edit hostel'} footer={<><Button variant="secondary" onClick={() => setHostelEdit(null)}>Cancel</Button><Button onClick={saveHostel}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Name" value={hf.name} onChange={(e) => setHf({ ...hf, name: e.target.value })} /><SelectField label="Type" value={hf.type} onChange={(e) => setHf({ ...hf, type: e.target.value })} options={[{ value: 'Boys', label: 'Boys' }, { value: 'Girls', label: 'Girls' }]} /><FormField label="Warden" value={hf.warden} onChange={(e) => setHf({ ...hf, warden: e.target.value })} /><span /><FormField label="Hostel fee per month (₹)" inputMode="numeric" value={hf.monthlyFee} onChange={(e) => setHf({ ...hf, monthlyFee: e.target.value })} /><FormField label="Mess fee per month (₹)" inputMode="numeric" value={hf.messFee} onChange={(e) => setHf({ ...hf, messFee: e.target.value })} /></div>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{error}</p>}
      </Modal>
      <Modal open={!!roomEdit} onClose={() => setRoomEdit(null)} size="sm" title={roomEdit?.room ? 'Edit room' : 'Add room'} footer={<><Button variant="secondary" onClick={() => setRoomEdit(null)}>Cancel</Button><Button onClick={saveRoom}>Save</Button></>}>
        <div className="space-y-4"><FormField label="Room number" value={rf.roomNo} onChange={(e) => setRf({ ...rf, roomNo: e.target.value })} /><div className="grid grid-cols-2 gap-4"><FormField label="Floor" inputMode="numeric" value={rf.floor} onChange={(e) => setRf({ ...rf, floor: e.target.value })} /><FormField label="Beds" inputMode="numeric" value={rf.capacity} onChange={(e) => setRf({ ...rf, capacity: e.target.value })} /></div>{error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}</div>
      </Modal>
      <ConfirmDialog open={!!delHostel} title="Delete hostel?" message={`${delHostel?.name} is removed from this browser’s demo data.`} onCancel={() => setDelHostel(null)} onConfirm={() => { remove.mutate([delHostel!.id], { onSuccess: () => toast.success('Hostel deleted') }); setDelHostel(null) }} />
    </div>
  )
}

function AllocationTab() {
  const toast = useToast()
  const h = useHostelData()
  const { create, remove } = useHostelAllocs()
  const { sectionLabel } = useClassLookup()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ studentId: '', hostelId: '', roomId: '', joinedOn: todayIso() })
  const [error, setError] = useState('')
  const [del, setDel] = useState<HostelAllocation | null>(null)
  const student = (id: string) => h.students.find((s) => s.id === id)
  const room = (id: string) => h.rooms.find((r) => r.id === id)
  const hostelOf = (a: HostelAllocation) => h.hostels.find((x) => x.id === room(a.roomId)?.hostelId)
  const rows = useMemo(() => h.allocs.filter((a) => !q || (student(a.studentId)?.name ?? '').toLowerCase().includes(q.toLowerCase())), [h.allocs, q, h.students]) // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = student(f.studentId)
  const hostelOptions = h.hostels.filter((x) => !chosen || chosen.gender === 'Other' || (x.type === 'Boys') === (chosen.gender === 'Male'))
  const save = () => {
    if (!f.studentId || !f.hostelId || !f.roomId) return setError('Choose a student, hostel and room.')
    const r = room(f.roomId)!
    if (h.occupants(r.id) >= r.capacity) return setError(`Room ${r.roomNo} is full.`)
    if (!f.joinedOn) return setError('Choose the joining date.')
    create.mutate({ studentId: f.studentId, roomId: f.roomId, joinedOn: f.joinedOn }, { onSuccess: () => toast.success('Hostel room allocated') }); setOpen(false)
  }
  const columns: Column<HostelAllocation>[] = [
    { key: 's', header: 'Student', sortValue: (a) => student(a.studentId)?.name ?? '', render: (a) => { const s = student(a.studentId); return <div><p className="font-semibold">{s?.name ?? 'Former student'}</p>{s && <p className="text-xs text-muted">{sectionLabel(s.classId, s.sectionId)}</p>}</div> } },
    { key: 'h', header: 'Hostel', render: (a) => hostelOf(a)?.name ?? '—' }, { key: 'r', header: 'Room', render: (a) => room(a.roomId)?.roomNo ?? '—' },
    { key: 'j', header: 'Joined', sortValue: (a) => a.joinedOn, render: (a) => format(parseISO(a.joinedOn), 'dd MMM yyyy') },
    { key: 'x', header: '', className: 'text-right', render: (a) => <Button size="sm" variant="ghost" onClick={() => setDel(a)}>Vacate</Button> },
  ]
  return (
    <Card>
      <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search resident" /><Button className="ml-auto" onClick={() => { setF({ studentId: '', hostelId: '', roomId: '', joinedOn: todayIso() }); setError(''); setOpen(true) }}><Plus className="size-4" /> Allocate room</Button></Toolbar>
      <DataTable caption="Hostel residents" rows={rows} columns={columns} emptyTitle="No residents" />
      <Modal open={open} onClose={() => setOpen(false)} size="sm" title="Allocate hostel room" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Allocate</Button></>}>
        <div className="space-y-4">
          <SelectField label="Student" placeholder="Choose" value={f.studentId} onChange={(e) => setF({ ...f, studentId: e.target.value, hostelId: '', roomId: '' })} options={h.students.filter((s) => s.status === 'Active' && !h.allocs.some((a) => a.studentId === s.id)).map((s) => ({ value: s.id, label: `${s.name} (${sectionLabel(s.classId, s.sectionId)})` }))} />
          <SelectField label="Hostel" placeholder={chosen ? 'Choose' : 'Choose student first'} value={f.hostelId} onChange={(e) => setF({ ...f, hostelId: e.target.value, roomId: '' })} options={hostelOptions.map((x) => ({ value: x.id, label: x.name }))} />
          <SelectField label="Room" placeholder="Choose" value={f.roomId} onChange={(e) => setF({ ...f, roomId: e.target.value })} options={h.rooms.filter((r) => r.hostelId === f.hostelId && h.occupants(r.id) < r.capacity).map((r) => ({ value: r.id, label: `Room ${r.roomNo} (${r.capacity - h.occupants(r.id)} free)` }))} />
          <DatePicker label="Joining date" value={f.joinedOn} onChange={(e) => setF({ ...f, joinedOn: e.target.value })} />
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Vacate room?" message={`${del ? student(del.studentId)?.name : ''} will no longer be a hostel resident.`} confirmLabel="Vacate" onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Room vacated') }); setDel(null) }} />
    </Card>
  )
}

function AttendanceTab() {
  const h = useHostelData()
  const [picked, setPicked] = useState('')
  const [date, setDate] = useState(todayIso())
  const hostel = h.hostels.find((x) => x.id === picked) ?? h.hostels[0]
  const people = h.allocs.filter((a) => h.rooms.find((r) => r.id === a.roomId)?.hostelId === hostel?.id).flatMap((a) => { const s = h.students.find((x) => x.id === a.studentId); return s ? [{ id: s.id, name: s.name, sub: `Room ${h.rooms.find((r) => r.id === a.roomId)?.roomNo}` }] : [] })
  if (!hostel) return null
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3"><div className="w-60"><SelectField label="Hostel" value={hostel.id} onChange={(e) => setPicked(e.target.value)} options={h.hostels.map((x) => ({ value: x.id, label: x.name }))} /></div><div className="w-44"><DatePicker label="Date (night roll call)" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value || todayIso())} /></div></div>
      <MarkSheet key={`${hostel.id}_${date}`} scope="hostel" scopeId={hostel.id} date={date} people={people} />
    </div>
  )
}

function FeesTab() {
  const h = useHostelData()
  const { sectionLabel } = useClassLookup()
  const rows = h.allocs.flatMap((a) => { const r = h.rooms.find((x) => x.id === a.roomId); const ho = h.hostels.find((x) => x.id === r?.hostelId); const s = h.students.find((x) => x.id === a.studentId); return s && ho ? [{ id: a.id, name: s.name, klass: sectionLabel(s.classId, s.sectionId), hostel: ho.name, fee: ho.monthlyFee, mess: ho.messFee, total: ho.monthlyFee + ho.messFee }] : [] })
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'n', header: 'Resident', sortValue: (r) => r.name, render: (r) => <div><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.klass}</p></div> }, { key: 'h', header: 'Hostel', render: (r) => r.hostel },
    { key: 'f', header: 'Hostel fee', render: (r) => formatINR(r.fee) }, { key: 'm', header: 'Mess fee', render: (r) => formatINR(r.mess) }, { key: 't', header: 'Per month', sortValue: (r) => r.total, render: (r) => <span className="font-bold">{formatINR(r.total)}</span> },
  ]
  return (
    <div className="space-y-4">
      <p role="note" className="rounded-xl bg-warning/15 px-4 py-2.5 text-sm font-medium text-warning-ink">These are the monthly hostel charges per resident. Collecting hostel fees is not linked to the Fees module in this demo.</p>
      <Card><Toolbar><p className="mr-auto text-sm text-muted">{rows.length} residents · {formatINR(rows.reduce((n, r) => n + r.total, 0))} per month</p><ExportButton disabled={!rows.length} onClick={() => downloadCsv('hostel-fees.csv', rows.map((r) => ({ Resident: r.name, Class: r.klass, Hostel: r.hostel, 'Hostel fee': r.fee, 'Mess fee': r.mess, 'Per month': r.total })))} /></Toolbar><DataTable caption="Hostel fee details" rows={rows} columns={columns} pageSize={10} /></Card>
    </div>
  )
}

export function HostelPage() {
  const [tab, setTab] = useState('hostels')
  const h = useHostelData()
  const beds = h.rooms.reduce((n, r) => n + r.capacity, 0)
  return (
    <>
      <PageHeader title="Hostel" description="Optional facility: hostels, rooms, resident allocation, roll call and charges." />
      <section className="grid gap-4 sm:grid-cols-3"><StatCard label="Hostels" value={String(h.hostels.length)} icon={Building} /><StatCard label="Residents" value={String(h.allocs.length)} icon={Users} hint={`${beds - h.allocs.length} beds free`} /><StatCard label="Beds" value={String(beds)} icon={BedDouble} /></section>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'hostels', label: 'Hostels and rooms' }, { value: 'allocation', label: 'Room allocation' }, { value: 'attendance', label: 'Hostel attendance' }, { value: 'fees', label: 'Fee details' }]} />
      {tab === 'hostels' && <HostelsTab />}{tab === 'allocation' && <AllocationTab />}{tab === 'attendance' && <AttendanceTab />}{tab === 'fees' && <FeesTab />}
    </>
  )
}
