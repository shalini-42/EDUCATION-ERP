import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CalendarDays, School, type LucideIcon } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { Card } from '@/components/ui/Card'
import { Avatar } from '@/components/common/Controls'
import { useAuth } from '@/features/auth/AuthContext'
import { useAnnouncements, useSchoolSettings, useYears } from '@/hooks/useSchoolData'
import { navByRole } from '@/lib/navigation'
import { visibleTo } from '@/lib/communication'
import { roleLabels } from '@/mocks/users'
import type { Tone } from '@/lib/tones'

export interface QuickAction { to: string; label: string; icon: LucideIcon }

/** Menu paths the signed-in role may open. Shortcuts and "View all" links only point at these. */
export function useAllowedLinks() {
  const { user } = useAuth()
  const allowed = new Set(user ? navByRole[user.role].flatMap((g) => g.items.map((i) => i.to)) : [])
  return { allowed, link: (to: string) => (allowed.has(to) ? to : undefined) }
}

/** A titled, tinted dashboard section with an optional "View all" link. */
export function Panel({ title, icon: Icon, tone, to, children, className }: { title: string; icon: LucideIcon; tone: Tone; to?: string; children: ReactNode; className?: string }) {
  return (
    <Card tone={tone} className={`p-5 ${className ?? ''}`}>
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--tone-icon)] text-white"><Icon className="size-[18px]" aria-hidden /></span>
        <h2 className="min-w-0 flex-1 text-base font-bold">{title}</h2>
        {to && <Link to={to} aria-label={`View all: ${title}`} className="text-xs font-bold text-royal-ink hover:underline">View all</Link>}
      </div>
      <div className="mt-4">{children}</div>
    </Card>
  )
}

export const EmptyLine = ({ children }: { children: ReactNode }) => <p className="rounded-xl border border-dashed border-[var(--tone-line)] bg-white/50 px-3 py-4 text-center text-sm text-muted">{children}</p>

/** Welcome panel: greeting, school, academic year, today's date, notices and the signed-in profile, then shortcuts. */
export function DashboardHero({ subtitle, actions = [] }: { subtitle: string; actions?: QuickAction[] }) {
  const { user } = useAuth()
  const { settings } = useSchoolSettings()
  const { records: years } = useYears()
  const { records: announcements } = useAnnouncements()
  const { allowed } = useAllowedLinks()
  const [now] = useState(() => new Date())
  if (!user) return null
  const year = years.find((y) => y.current)?.label
  const since = format(subDays(now, 14), 'yyyy-MM-dd')
  const recent = visibleTo(announcements, user.role).filter((a) => a.date >= since).length
  const first = user.name.split(' ')[0]
  const noticesLink = allowed.has('/communication') ? '/communication' : undefined
  const notices = (
    <span className="flex items-center gap-2"><Bell className="size-4 text-royal-ink" aria-hidden />
      <span><span className="font-bold">{recent}</span> new notice{recent === 1 ? '' : 's'}<span className="sr-only"> in the last 14 days</span></span>
    </span>
  )
  return (
    <section aria-label="Welcome" className="hero rounded-3xl p-5 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold text-royal-ink">
            <span className="inline-flex items-center gap-1.5"><School className="size-4" aria-hidden />{settings.name}</span>
            {year && <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />Academic year {year}</span>}
          </p>
          <p className="mt-2 inline-block rounded-full bg-white/70 px-3 py-0.5 text-xs font-bold text-royal-ink">{roleLabels[user.role]} dashboard</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-royal-deep sm:text-3xl">Welcome back, {first}</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">{subtitle}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-nowrap">
          <div className="rounded-2xl border border-[var(--tone-line)] bg-header/80 px-4 py-2.5 text-sm shadow-card">
            <p className="font-bold text-ink">{format(now, 'EEEE')}</p>
            <p className="text-xs text-muted">{format(now, 'd MMMM yyyy')}</p>
          </div>
          <div className="rounded-2xl border border-[var(--tone-line)] bg-header/80 px-4 py-2.5 text-sm shadow-card">
            {noticesLink ? <Link to={noticesLink} className="hover:text-royal-ink">{notices}</Link> : notices}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[var(--tone-line)] bg-header/80 px-3 py-2 shadow-card">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 text-sm"><p className="truncate font-bold text-ink">{user.name}</p><p className="text-xs text-muted">{roleLabels[user.role]}</p></div>
          </div>
        </div>
      </div>
      {actions.length > 0 && (
        <nav aria-label="Quick actions" className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {actions.filter((a) => allowed.has(a.to)).map(({ to, label, icon: Icon }) => (
            <Link key={to + label} to={to} className="flex items-center gap-2 rounded-xl border border-royal/20 bg-header px-3.5 py-2.5 text-sm font-semibold text-royal-ink shadow-card transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
              <Icon className="size-4 shrink-0" aria-hidden />{label}
            </Link>
          ))}
        </nav>
      )}
    </section>
  )
}
