import { TransportSummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { Bus, Pencil, Plus, Trash2, UserRound, Users, Wallet } from 'lucide-react'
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
import { downloadCsv } from '@/lib/csv'
import { formatINR } from '@/lib/utils'
import { useClassLookup, useDrivers, useRoutes, useStudents, useTransportAllocs, useVehicles } from '@/hooks/useSchoolData'
import type { Driver, TransportAllocation, TransportRoute, Vehicle } from '@/types/school'

const fmt = (d: string) => { try { return format(parseISO(d), 'dd MMM yyyy') } catch { return d } }
function Expiry({ date }: { date: string }) {
  const days = differenceInCalendarDays(parseISO(date), new Date())
  return <StatusBadge tone={days < 0 ? 'danger' : days <= 30 ? 'warning' : 'success'}>{days < 0 ? `Expired ${fmt(date)}` : days <= 30 ? `Expires ${fmt(date)}` : fmt(date)}</StatusBadge>
}

const vehicleSchema = z.object({ regNo: z.string().trim().min(6, 'Enter the registration number'), type: z.enum(['Bus', 'Van']), capacity: z.string().regex(/^(?:[1-9]|[1-7]\d|80)$/, 'Enter seats from 1 to 80'), driverId: z.string().optional(), status: z.enum(['Active', 'Maintenance']), insuranceExpiry: z.string().min(1, 'Choose a date'), fitnessExpiry: z.string().min(1, 'Choose a date') })
type VehicleValues = z.infer<typeof vehicleSchema>
function VehiclesTab() {
  const toast = useToast()
  const { records, create, update, remove } = useVehicles()
  const { records: drivers } = useDrivers()
  const { records: routes } = useRoutes()
  const [editing, setEditing] = useState<Vehicle | 'new' | null>(null)
  const [del, setDel] = useState<Vehicle | null>(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<VehicleValues>({ resolver: zodResolver(vehicleSchema) })
  useEffect(() => { if (editing) { const v = editing === 'new' ? null : editing; reset({ regNo: v?.regNo ?? '', type: v?.type ?? 'Bus', capacity: String(v?.capacity ?? 40), driverId: v?.driverId ?? '', status: v?.status ?? 'Active', insuranceExpiry: v?.insuranceExpiry ?? '', fitnessExpiry: v?.fitnessExpiry ?? '' }) } }, [editing, reset])
  const driver = (id?: string) => drivers.find((d) => d.id === id)?.name ?? 'Not assigned'
  const submit = handleSubmit((v) => {
    const data = { ...v, capacity: Number(v.capacity), driverId: v.driverId || undefined }
    if (editing === 'new') create.mutate(data, { onSuccess: () => toast.success('Vehicle added') }); else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('Vehicle updated') })
    setEditing(null)
  })
  const columns: Column<Vehicle>[] = [
    { key: 'r', header: 'Vehicle', sortValue: (v) => v.regNo, render: (v) => <div><p className="font-semibold">{v.regNo}</p><p className="text-xs text-muted">{v.type} · {v.capacity} seats</p></div> },
    { key: 'd', header: 'Driver', render: (v) => driver(v.driverId) },
    { key: 's', header: 'Status', render: (v) => <StatusBadge tone={v.status === 'Active' ? 'success' : 'warning'}>{v.status}</StatusBadge> },
    { key: 'i', header: 'Insurance', sortValue: (v) => v.insuranceExpiry, render: (v) => <Expiry date={v.insuranceExpiry} /> },
    { key: 'f', header: 'Fitness', sortValue: (v) => v.fitnessExpiry, render: (v) => <Expiry date={v.fitnessExpiry} /> },
    { key: 'a', header: '', className: 'w-24 text-right', render: (v) => <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${v.regNo}`} onClick={() => setEditing(v)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${v.regNo}`} onClick={() => routes.some((r) => r.vehicleId === v.id) ? toast.error('This vehicle is assigned to a route. Reassign the route first.') : setDel(v)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <Card>
      <Toolbar><h2 className="mr-auto font-bold">Vehicles</h2><Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add vehicle</Button></Toolbar>
      <DataTable caption="Vehicles" rows={records} columns={columns} />
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title={editing === 'new' ? 'Add vehicle' : 'Edit vehicle'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="grid gap-4 sm:grid-cols-2">
          <FormField label="Registration number" error={errors.regNo?.message} {...register('regNo')} />
          <SelectField label="Type" options={[{ value: 'Bus', label: 'Bus' }, { value: 'Van', label: 'Van' }]} {...register('type')} />
          <FormField label="Seats" inputMode="numeric" error={errors.capacity?.message} {...register('capacity')} />
          <SelectField label="Driver" placeholder="Not assigned" options={drivers.map((d) => ({ value: d.id, label: d.name }))} {...register('driverId')} />
          <SelectField label="Status" options={[{ value: 'Active', label: 'Active' }, { value: 'Maintenance', label: 'Maintenance' }]} {...register('status')} />
          <span />
          <DatePicker label="Insurance valid until" error={errors.insuranceExpiry?.message} {...register('insuranceExpiry')} />
          <DatePicker label="Fitness valid until" error={errors.fitnessExpiry?.message} {...register('fitnessExpiry')} />
        </form>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete vehicle?" message={`${del?.regNo} is removed from this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Vehicle deleted') }); setDel(null) }} />
    </Card>
  )
}

const driverSchema = z.object({ name: z.string().trim().min(2, 'Enter the name'), phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'), licenseNo: z.string().trim().min(8, 'Enter the licence number'), licenseExpiry: z.string().min(1, 'Choose a date') })
type DriverValues = z.infer<typeof driverSchema>
function DriversTab() {
  const toast = useToast()
  const { records, create, update, remove } = useDrivers()
  const { records: vehicles } = useVehicles()
  const [editing, setEditing] = useState<Driver | 'new' | null>(null)
  const [del, setDel] = useState<Driver | null>(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<DriverValues>({ resolver: zodResolver(driverSchema) })
  useEffect(() => { if (editing) { const d = editing === 'new' ? null : editing; reset({ name: d?.name ?? '', phone: d?.phone ?? '', licenseNo: d?.licenseNo ?? '', licenseExpiry: d?.licenseExpiry ?? '' }) } }, [editing, reset])
  const submit = handleSubmit((v) => { if (editing === 'new') create.mutate(v, { onSuccess: () => toast.success('Driver added') }); else if (editing) update.mutate({ id: editing.id, patch: v }, { onSuccess: () => toast.success('Driver updated') }); setEditing(null) })
  const columns: Column<Driver>[] = [
    { key: 'n', header: 'Driver', sortValue: (d) => d.name, render: (d) => <div><p className="font-semibold">{d.name}</p><p className="text-xs text-muted">{d.phone}</p></div> },
    { key: 'l', header: 'Licence no.', render: (d) => d.licenseNo },
    { key: 'e', header: 'Licence valid until', sortValue: (d) => d.licenseExpiry, render: (d) => <Expiry date={d.licenseExpiry} /> },
    { key: 'v', header: 'Vehicle', render: (d) => vehicles.find((v) => v.driverId === d.id)?.regNo ?? 'Not assigned' },
    { key: 'a', header: '', className: 'w-24 text-right', render: (d) => <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${d.name}`} onClick={() => setEditing(d)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${d.name}`} onClick={() => vehicles.some((v) => v.driverId === d.id) ? toast.error('This driver is assigned to a vehicle. Reassign the vehicle first.') : setDel(d)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  return (
    <Card>
      <Toolbar><h2 className="mr-auto font-bold">Drivers</h2><Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add driver</Button></Toolbar>
      <DataTable caption="Drivers" rows={records} columns={columns} />
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title={editing === 'new' ? 'Add driver' : 'Edit driver'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="grid gap-4 sm:grid-cols-2">
          <FormField label="Name" error={errors.name?.message} {...register('name')} /><FormField label="Phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
          <FormField label="Licence number" error={errors.licenseNo?.message} {...register('licenseNo')} /><DatePicker label="Licence valid until" error={errors.licenseExpiry?.message} {...register('licenseExpiry')} />
        </form>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete driver?" message={`${del?.name} is removed from this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Driver deleted') }); setDel(null) }} />
    </Card>
  )
}

function RoutesTab() {
  const toast = useToast()
  const { records, create, update, remove } = useRoutes()
  const { records: vehicles } = useVehicles()
  const { records: allocs } = useTransportAllocs()
  const [editing, setEditing] = useState<TransportRoute | 'new' | null>(null)
  const [f, setF] = useState({ name: '', vehicleId: '', fee: '', stops: [{ id: '', name: '', pickupTime: '' }] })
  const [error, setError] = useState('')
  const [del, setDel] = useState<TransportRoute | null>(null)
  useEffect(() => { if (editing) { const r = editing === 'new' ? null : editing; setF({ name: r?.name ?? '', vehicleId: r?.vehicleId ?? '', fee: String(r?.monthlyFee ?? ''), stops: r?.stops.length ? r.stops : [{ id: '', name: '', pickupTime: '' }] }); setError('') } }, [editing])
  const save = () => {
    const stops = f.stops.filter((s) => s.name.trim())
    if (f.name.trim().length < 3) return setError('Enter a route name.')
    if (!/^\d+$/.test(f.fee) || Number(f.fee) < 1) return setError('Enter the monthly fee as a whole number of rupees.')
    if (stops.length < 1) return setError('Add at least one stop.')
    if (stops.some((s) => !s.pickupTime.trim())) return setError('Every stop needs a pickup time.')
    const base = Date.now()
    const data = { name: f.name.trim(), vehicleId: f.vehicleId || undefined, monthlyFee: Number(f.fee), stops: stops.map((s, i) => ({ id: s.id || `rs${base}${i}`, name: s.name.trim(), pickupTime: s.pickupTime.trim() })) }
    if (editing === 'new') create.mutate(data, { onSuccess: () => toast.success('Route added') }); else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('Route updated') })
    setEditing(null)
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add route</Button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        {records.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-start justify-between gap-2"><div><h2 className="font-bold text-royal-deep">{r.name}</h2><p className="text-xs text-muted">{vehicles.find((v) => v.id === r.vehicleId)?.regNo ?? 'No vehicle'} · {formatINR(r.monthlyFee)} per month · {allocs.filter((a) => a.routeId === r.id).length} students</p></div>
              <div className="flex gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${r.name}`} onClick={() => allocs.some((a) => a.routeId === r.id) ? toast.error('Students are allocated to this route. Move them first.') : setDel(r)}><Trash2 className="size-4 text-danger-ink" /></Button></div></div>
            <ol className="mt-3 space-y-2">{r.stops.map((s, i) => <li key={s.id} className="flex items-center gap-3 text-sm"><span className="grid size-6 place-items-center rounded-full bg-sky-soft text-xs font-bold text-royal-ink">{i + 1}</span><span className="flex-1 font-medium">{s.name}</span><span className="text-xs text-muted">{s.pickupTime}</span></li>)}</ol>
          </Card>
        ))}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title={editing === 'new' ? 'Add route' : 'Edit route'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3"><FormField label="Route name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><SelectField label="Vehicle" placeholder="None" value={f.vehicleId} onChange={(e) => setF({ ...f, vehicleId: e.target.value })} options={vehicles.map((v) => ({ value: v.id, label: v.regNo }))} /><FormField label="Monthly fee (₹)" inputMode="numeric" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} /></div>
          <fieldset><legend className="mb-2 text-sm font-semibold">Stops in order</legend>
            <div className="space-y-2">{f.stops.map((s, i) => <div key={i} className="flex gap-2"><input aria-label={`Stop ${i + 1} name`} placeholder="Stop name" value={s.name} onChange={(e) => setF({ ...f, stops: f.stops.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} className="h-10 flex-1 rounded-xl border border-line px-3 text-sm focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15" /><input aria-label={`Stop ${i + 1} pickup time`} placeholder="6:45 AM" value={s.pickupTime} onChange={(e) => setF({ ...f, stops: f.stops.map((x, j) => j === i ? { ...x, pickupTime: e.target.value } : x) })} className="h-10 w-28 rounded-xl border border-line px-3 text-sm focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15" /><Button size="icon" variant="ghost" aria-label={`Remove stop ${i + 1}`} disabled={f.stops.length === 1} onClick={() => setF({ ...f, stops: f.stops.filter((_, j) => j !== i) })}><Trash2 className="size-4" /></Button></div>)}</div>
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => setF({ ...f, stops: [...f.stops, { id: '', name: '', pickupTime: '' }] })}><Plus className="size-4" /> Add stop</Button>
          </fieldset>
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete route?" message={`${del?.name} and its stops are removed from this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Route deleted') }); setDel(null) }} />
    </div>
  )
}

function AllocationTab() {
  const toast = useToast()
  const { records: allocs, create, remove } = useTransportAllocs()
  const { records: routes } = useRoutes()
  const { records: vehicles } = useVehicles()
  const { records: students } = useStudents()
  const { sectionLabel } = useClassLookup()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ studentId: '', routeId: '', stopId: '' })
  const [error, setError] = useState('')
  const [del, setDel] = useState<TransportAllocation | null>(null)
  const name = (id: string) => students.find((s) => s.id === id)
  const rows = useMemo(() => allocs.filter((a) => !q || (name(a.studentId)?.name ?? '').toLowerCase().includes(q.toLowerCase())), [allocs, q, students]) // eslint-disable-line react-hooks/exhaustive-deps
  const route = routes.find((r) => r.id === f.routeId)
  const save = () => {
    if (!f.studentId || !f.routeId || !f.stopId) return setError('Choose a student, route and stop.')
    const vehicle = vehicles.find((v) => v.id === route?.vehicleId)
    if (!vehicle) return setError('This route has no vehicle assigned yet.')
    if (vehicle.status === 'Maintenance') return setError(`${vehicle.regNo} is under maintenance. Choose another route.`)
    if (allocs.filter((a) => a.routeId === f.routeId).length >= vehicle.capacity) return setError(`${vehicle.regNo} is full (${vehicle.capacity} seats).`)
    create.mutate(f, { onSuccess: () => toast.success('Transport allocated') }); setOpen(false)
  }
  const columns: Column<TransportAllocation>[] = [
    { key: 's', header: 'Student', sortValue: (a) => name(a.studentId)?.name ?? '', render: (a) => { const s = name(a.studentId); return <div><p className="font-semibold">{s?.name ?? 'Former student'}</p>{s && <p className="text-xs text-muted">{sectionLabel(s.classId, s.sectionId)}</p>}</div> } },
    { key: 'r', header: 'Route', render: (a) => routes.find((r) => r.id === a.routeId)?.name ?? 'Removed route' },
    { key: 'st', header: 'Stop', render: (a) => routes.find((r) => r.id === a.routeId)?.stops.find((s) => s.id === a.stopId)?.name ?? '—' },
    { key: 'f', header: 'Monthly fee', render: (a) => formatINR(routes.find((r) => r.id === a.routeId)?.monthlyFee ?? 0) },
    { key: 'x', header: '', className: 'w-16 text-right', render: (a) => <Button size="icon" variant="ghost" aria-label="Remove allocation" onClick={() => setDel(a)}><Trash2 className="size-4 text-danger-ink" /></Button> },
  ]
  return (
    <Card>
      <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search student" /><Button className="ml-auto" onClick={() => { setF({ studentId: '', routeId: '', stopId: '' }); setError(''); setOpen(true) }}><Plus className="size-4" /> Allocate student</Button></Toolbar>
      <DataTable caption="Student transport allocation" rows={rows} columns={columns} emptyTitle="No allocations" />
      <Modal open={open} onClose={() => setOpen(false)} size="sm" title="Allocate transport" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Allocate</Button></>}>
        <div className="space-y-4">
          <SelectField label="Student" placeholder="Choose" value={f.studentId} onChange={(e) => setF({ ...f, studentId: e.target.value })} options={students.filter((s) => s.status === 'Active' && !allocs.some((a) => a.studentId === s.id)).map((s) => ({ value: s.id, label: `${s.name} (${sectionLabel(s.classId, s.sectionId)})` }))} />
          <SelectField label="Route" placeholder="Choose" value={f.routeId} onChange={(e) => setF({ ...f, routeId: e.target.value, stopId: '' })} options={routes.map((r) => ({ value: r.id, label: r.name }))} />
          <SelectField label="Stop" placeholder={route ? 'Choose' : 'Choose route first'} value={f.stopId} onChange={(e) => setF({ ...f, stopId: e.target.value })} options={(route?.stops ?? []).map((s) => ({ value: s.id, label: `${s.name} (${s.pickupTime})` }))} />
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
        </div>
      </Modal>
      <ConfirmDialog open={!!del} title="Remove transport?" message="The student will no longer have a seat on this route." confirmLabel="Remove" onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Allocation removed') }); setDel(null) }} />
    </Card>
  )
}

function ReportsTab() {
  const { records: routes } = useRoutes(); const { records: vehicles } = useVehicles(); const { records: allocs } = useTransportAllocs(); const { records: drivers } = useDrivers()
  const rows = routes.map((r) => { const v = vehicles.find((x) => x.id === r.vehicleId); const n = allocs.filter((a) => a.routeId === r.id).length; return { id: r.id, name: r.name, vehicle: v?.regNo ?? '—', seats: v?.capacity ?? 0, students: n, pct: v ? Math.round((n / v.capacity) * 100) : 0, revenue: n * r.monthlyFee } })
  const soon = [...vehicles.flatMap((v) => [{ id: `${v.id}i`, what: `${v.regNo} insurance`, date: v.insuranceExpiry }, { id: `${v.id}f`, what: `${v.regNo} fitness`, date: v.fitnessExpiry }]), ...drivers.map((d) => ({ id: `${d.id}l`, what: `${d.name} licence`, date: d.licenseExpiry }))].filter((x) => differenceInCalendarDays(parseISO(x.date), new Date()) <= 30).sort((a, b) => a.date.localeCompare(b.date))
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'n', header: 'Route', sortValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 'v', header: 'Vehicle', render: (r) => r.vehicle },
    { key: 's', header: 'Students / seats', render: (r) => `${r.students} / ${r.seats}` }, { key: 'p', header: 'Utilisation', sortValue: (r) => r.pct, render: (r) => <StatusBadge tone={r.pct > 90 ? 'warning' : 'neutral'}>{r.pct}%</StatusBadge> }, { key: 'r', header: 'Monthly revenue', sortValue: (r) => r.revenue, render: (r) => formatINR(r.revenue) },
  ]
  return (
    <div className="space-y-4">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active vehicles" value={String(vehicles.filter((v) => v.status === 'Active').length)} icon={Bus} hint={`${vehicles.length} in fleet`} /><StatCard label="Drivers" value={String(drivers.length)} icon={UserRound} />
        <StatCard label="Students using transport" value={String(allocs.length)} icon={Users} /><StatCard label="Monthly revenue" value={formatINR(rows.reduce((n, r) => n + r.revenue, 0))} icon={Wallet} />
      </section>
      <Card><Toolbar><h2 className="mr-auto font-bold">Route utilisation</h2><ExportButton onClick={() => downloadCsv('transport-report.csv', rows.map((r) => ({ Route: r.name, Vehicle: r.vehicle, Students: r.students, Seats: r.seats, 'Utilisation %': r.pct, 'Monthly revenue': r.revenue })))} /></Toolbar><DataTable caption="Route utilisation" rows={rows} columns={columns} /></Card>
      <Card tone="accent" className="p-5"><h2 className="font-bold">Documents expired or expiring within 30 days</h2><ul className="mt-3 divide-y divide-line">{soon.map((x) => <li key={x.id} className="flex items-center justify-between py-2.5 text-sm"><span className="font-semibold">{x.what}</span><Expiry date={x.date} /></li>)}{soon.length === 0 && <li className="py-3 text-sm text-muted">Nothing expires in the next 30 days.</li>}</ul></Card>
    </div>
  )
}

export function TransportPage() {
  const [tab, setTab] = useState('vehicles')
  return (
    <>
      <PageHeader title="Transport" description="Vehicles, drivers, routes, stops and student allocation." />
      <TransportSummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'vehicles', label: 'Vehicles' }, { value: 'drivers', label: 'Drivers' }, { value: 'routes', label: 'Routes and stops' }, { value: 'allocation', label: 'Student allocation' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'vehicles' && <VehiclesTab />}{tab === 'drivers' && <DriversTab />}{tab === 'routes' && <RoutesTab />}{tab === 'allocation' && <AllocationTab />}{tab === 'reports' && <ReportsTab />}
    </>
  )
}
