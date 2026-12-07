import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronDown, X } from 'lucide-react'
import { Logo } from '@/components/common/Logo'
import { navByRole, type NavGroup } from '@/lib/navigation'
import { useAuth } from '@/features/auth/AuthContext'
import { cn } from '@/lib/utils'

function Group({ group, onNavigate }: { group: NavGroup; onNavigate: () => void }) {
  const [open, setOpen] = useState(true)
  const id = `grp-${group.label ?? 'main'}`.replace(/\W+/g, '-')
  return (
    <div>
      {group.label && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={id}
          className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold text-white/75 transition-colors hover:text-white"
        >
          {group.label}
          <ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden />
        </button>
      )}
      {open && (
        <ul id={id} className="mt-1 space-y-0.5">
          {group.items.map(({ label, icon: Icon, to, phase }) => (
            <li key={label}>
              {to ? (
                <NavLink
                  to={to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                      isActive ? 'bg-white text-royal-deep shadow-[0_6px_16px_-6px_rgb(0_0_0/0.35)]' : 'text-white/80 hover:bg-white/10 hover:text-white',
                    )
                  }
                >
                  <Icon className="size-[18px]" aria-hidden />
                  {label}
                </NavLink>
              ) : (
                <span
                  aria-disabled="true"
                  title={`Built in Phase ${phase}`}
                  className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/40"
                >
                  <Icon className="size-[18px]" aria-hidden />
                  <span className="flex-1">{label}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/60">Phase {phase}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function AppSidebar({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) {
  const { user } = useAuth()
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen, onClose])
  if (!user) return null
  const groups = navByRole[user.role]
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-royal-deep/40 backdrop-blur-sm lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        aria-label="Sidebar"
        className={cn(
          'gloss-deep print:hidden fixed inset-y-0 left-0 z-50 flex w-72 flex-col transition-[transform,visibility] duration-300 lg:visible lg:translate-x-0',
          // When the mobile drawer is closed it is hidden from keyboard and screen reader users too.
          mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Logo light />
          <button type="button" onClick={onClose} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-white/80 hover:bg-white/10 lg:hidden">
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label="Main navigation" className="flex-1 space-y-4 overflow-y-auto px-3 pb-6 pt-2">
          {groups.map((g, i) => <Group key={g.label ?? i} group={g} onNavigate={onClose} />)}
        </nav>
        <p className="border-t border-white/10 px-5 py-3 text-[11px] text-white/70">Demo build · mock data only</p>
      </aside>
    </>
  )
}
