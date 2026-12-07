import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, GraduationCap, Search, Users } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { useParents, useStaff, useStudents } from '@/hooks/useSchoolData'
import { usePopover } from '@/hooks/usePopover'
import type { Role } from '@/types/roles'

const MAX = 4
/** Which record types each role is allowed to open from search. */
const scope: Partial<Record<Role, { students: boolean; parents: boolean; staff: boolean }>> = {
  institution_admin: { students: true, parents: true, staff: true },
  principal: { students: true, parents: true, staff: true },
  hr_manager: { students: false, parents: false, staff: true },
}

export function canSearch(role: Role) { return !!scope[role] }

export function GlobalSearch() {
  const { user } = useAuth()
  const { records: students } = useStudents()
  const { records: parents } = useParents()
  const { records: staff } = useStaff()
  const [q, setQ] = useState('')
  const { open, setOpen, ref } = usePopover()
  const allowed = user ? scope[user.role] : undefined
  const term = q.trim().toLowerCase()

  const groups = useMemo(() => {
    if (term.length < 2 || !allowed) return []
    const hit = (s: string) => s.toLowerCase().includes(term)
    return [
      { label: 'Students', icon: GraduationCap, items: allowed.students ? students.filter((s) => hit(`${s.name} ${s.admissionNo}`)).slice(0, MAX).map((s) => ({ id: s.id, text: s.name, sub: s.admissionNo, to: `/students/${s.id}` })) : [] },
      { label: 'Parents', icon: Users, items: allowed.parents ? parents.filter((p) => hit(`${p.name} ${p.phone}`)).slice(0, MAX).map((p) => ({ id: p.id, text: p.name, sub: p.phone, to: `/parents/${p.id}` })) : [] },
      { label: 'Staff', icon: Briefcase, items: allowed.staff ? staff.filter((s) => hit(`${s.name} ${s.empNo} ${s.designation}`)).slice(0, MAX).map((s) => ({ id: s.id, text: s.name, sub: s.designation, to: `/staff/${s.id}` })) : [] },
    ].filter((g) => g.items.length > 0)
  }, [term, allowed, students, parents, staff])

  if (!allowed) return <div className="ml-auto" />
  const label = allowed.students ? 'Search students, parents and staff' : 'Search staff'
  const showPanel = open && term.length >= 2
  return (
    <div ref={ref} className="relative min-w-0 flex-1 mx-2">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search" value={q} aria-label={label} placeholder={label} autoComplete="off"
        onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)}
        className="h-10 w-full rounded-xl border border-line bg-white/80 pl-10 pr-3 text-sm placeholder:text-muted/80 focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15"
      />
      {showPanel && (
        <div role="region" aria-label="Search results" className="surface absolute left-0 right-0 top-12 z-50 max-h-[70vh] overflow-y-auto p-2 shadow-[var(--shadow-lift)]">
          <p role="status" className="sr-only">{groups.reduce((n, g) => n + g.items.length, 0)} results</p>
          {groups.length === 0 && <p className="px-3 py-3 text-sm text-muted">No matches for “{q.trim()}”.</p>}
          {groups.map(({ label: gl, icon: Icon, items }) => (
            <div key={gl} className="py-1">
              <p className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-muted"><Icon className="size-3.5" aria-hidden />{gl}</p>
              <ul>{items.map((it) => (
                <li key={it.id}><Link to={it.to} onClick={() => { setOpen(false); setQ('') }} className="block rounded-lg px-3 py-2 hover:bg-ice focus-visible:bg-ice"><span className="block text-sm font-semibold text-ink">{it.text}</span><span className="block text-xs text-muted">{it.sub}</span></Link></li>
              ))}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
