import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { LayoutGrid, Table2 } from 'lucide-react'
import { Avatar } from '@/components/common/Controls'
import { cn } from '@/lib/utils'

export type DirectoryView = 'table' | 'cards'

/** Table / card switch for directory pages. */
export function ViewToggle({ value, onChange }: { value: DirectoryView; onChange: (v: DirectoryView) => void }) {
  const opt = (v: DirectoryView, label: string, Icon: LucideIcon) => (
    <button type="button" onClick={() => onChange(v)} aria-pressed={value === v}
      className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors', value === v ? 'gloss text-white' : 'text-muted hover:bg-white/70 hover:text-royal-ink')}>
      <Icon className="size-3.5" aria-hidden />{label}
    </button>
  )
  return <div role="group" aria-label="View" className="ml-auto flex gap-1 rounded-xl bg-white/55 p-1 ring-1 ring-inset ring-[var(--tone-line)]">{opt('table', 'Table', Table2)}{opt('cards', 'Cards', LayoutGrid)}</div>
}

export interface DirectoryDetail { icon: LucideIcon; text: string }

/** A person card: avatar, name, a status badge, a few icon lines, and actions. */
export function DirectoryCard({ name, photo, subtitle, badge, details, chips, actions, onOpen }: { name: string; photo?: string; subtitle: string; badge: ReactNode; details: DirectoryDetail[]; chips?: string[]; actions?: ReactNode; onOpen: () => void }) {
  return (
    <li className="surface group relative flex flex-col gap-4 p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className="flex items-start gap-3">
        <Avatar name={name} src={photo} />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onOpen} className="block max-w-full truncate text-left text-base font-bold text-ink after:absolute after:inset-0 after:rounded-2xl hover:text-royal-ink focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-royal-bright">{name}</button>
          <p className="truncate text-xs text-muted">{subtitle}</p>
        </div>
        {badge}
      </div>
      <ul className="space-y-1.5 text-sm text-ink/90">
        {details.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-2"><Icon className="size-4 shrink-0 text-[var(--tone-icon)]" aria-hidden /><span className="truncate">{text}</span></li>)}
      </ul>
      {chips && chips.length > 0 && <ul className="flex flex-wrap gap-1.5">{chips.map((c) => <li key={c} className="rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-semibold text-royal-ink ring-1 ring-inset ring-[var(--tone-line)]">{c}</li>)}</ul>}
      {actions && <div className="relative z-10 -mb-1 flex justify-end gap-1 border-t border-[var(--tone-line)] pt-2">{actions}</div>}
    </li>
  )
}
