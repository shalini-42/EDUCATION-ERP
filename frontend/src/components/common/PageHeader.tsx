import type { ReactNode } from 'react'
import { useInRouterContext, useLocation } from 'react-router-dom'
import { LayoutDashboard } from 'lucide-react'
import { navByRole } from '@/lib/navigation'

const items = Object.values(navByRole).flat().flatMap((g) => g.items)

function ModuleIcon() {
  const root = `/${useLocation().pathname.split('/')[1]}`
  const Icon = items.find((i) => i.to === root)?.icon ?? LayoutDashboard
  return (
    <span aria-hidden className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-[var(--tone-icon)] text-white shadow-lift sm:grid print:hidden">
      <Icon className="size-6" />
    </span>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  const routed = useInRouterContext()
  return (
    <div className="hero flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 items-center gap-4">
        {routed && <ModuleIcon />}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-royal-deep sm:text-[1.7rem]">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
