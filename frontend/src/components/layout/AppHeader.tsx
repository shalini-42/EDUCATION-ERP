import { useState } from 'react'
import { Bell, CircleHelp, LogOut, Menu, UserRound } from 'lucide-react'
import { GlobalSearch } from './GlobalSearch'
import { HelpDialog } from './HelpDialog'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthContext'
import { roleLabels } from '@/mocks/users'
import { useAnnouncements, useSchoolSettings } from '@/hooks/useSchoolData'
import { visibleTo } from '@/lib/communication'
import { format, parseISO } from 'date-fns'
import { usePopover } from '@/hooks/usePopover'

const iconBtn = 'relative grid size-10 place-items-center rounded-xl text-muted transition-colors hover:bg-sky-soft hover:text-royal-ink'

function NotificationPanel() {
  const { open, setOpen, ref } = usePopover()
  const { user } = useAuth()
  const { records } = useAnnouncements()
  const notifications = user ? visibleTo(records, user.role).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map((a) => ({ id: a.id, title: a.title, time: format(parseISO(a.date), 'dd MMM yyyy') })) : []
  return (
    <div ref={ref} className="relative">
      <button type="button" className={iconBtn} aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bell className="size-5" />
        <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-danger ring-2 ring-white" />
      </button>
      {open && (
        <div className="surface popover absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] p-2 shadow-[var(--shadow-lift)]">
          <p className="px-3 py-2 text-sm font-bold text-ink">Notifications</p>
          {notifications.length === 0 && <p className="px-3 py-3 text-sm text-muted">No notifications.</p>}
          <ul>
            {notifications.map((n) => (
              <li key={n.id} className="rounded-xl px-3 py-2.5 hover:bg-ice">
                <p className="text-sm font-semibold text-ink">{n.title}</p>
                <p className="text-xs text-muted">{n.time}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function ProfileMenu() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { open, setOpen, ref } = usePopover()
  if (!user) return null
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2.5 rounded-xl p-1 pr-2 transition-colors hover:bg-sky-soft">
        <span className="gloss grid size-9 place-items-center rounded-lg text-xs font-bold text-white">{user.initials}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-ink">{user.name}</span>
          <span className="block text-xs text-muted">{roleLabels[user.role]}</span>
        </span>
      </button>
      {open && (
        <div role="menu" className="surface popover absolute right-0 top-12 z-50 w-56 p-1.5 shadow-[var(--shadow-lift)]">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); navigate('/profile') }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-ice">
            <UserRound className="size-4 text-muted" /> My profile
          </button>
          <button role="menuitem" type="button" onClick={() => { signOut(); navigate('/login') }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger-ink hover:bg-danger/5">
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function AppHeader({ onMenu }: { onMenu: () => void }) {
  const { settings } = useSchoolSettings()
  const [helpOpen, setHelpOpen] = useState(false)
  return (
    <header className="print:hidden sticky top-0 z-30 flex w-full min-w-0 h-16 items-center gap-4 border-b border-line bg-header px-4 shadow-[0_1px_0_rgb(30_41_59/0.02)] sm:px-6">
      <button type="button" onClick={onMenu} aria-label="Open menu" className={`${iconBtn} lg:hidden`}><Menu className="size-5" /></button>
      <div className="hidden min-w-0 md:block">
        <p className="truncate text-sm font-bold text-royal-deep">{settings.name}</p>
        <p className="text-xs text-muted">Academic year 2026–27</p>
      </div>
      <div className="min-w-0 flex-1">
  <GlobalSearch />
</div>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" className={iconBtn} aria-label="Help" onClick={() => setHelpOpen(true)}><CircleHelp className="size-5" /></button>
        <NotificationPanel />
        <ProfileMenu />
      </div>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </header>
  )
}
