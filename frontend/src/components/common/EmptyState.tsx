import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="m-3 flex flex-col items-center rounded-2xl border border-dashed border-[var(--tone-icon)]/35 bg-ice px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-[var(--tone-bg)] text-[var(--tone-icon)]"><Icon className="size-6" aria-hidden /></span>
      <h2 className="mt-4 text-base font-bold text-ink">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
