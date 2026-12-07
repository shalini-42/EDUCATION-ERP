import type { LucideIcon } from 'lucide-react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/utils'

export interface StatCardProps {
  label: string
  value: string
  icon: LucideIcon
  trend?: { value: string; up: boolean }
  hint?: string
}

export function StatCard({ label, value, icon: Icon, trend, hint }: StatCardProps) {
  return (
    <Card className="p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-lift)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{value}</p>
        </div>
        <span className="gloss grid size-11 shrink-0 place-items-center rounded-xl text-white"><Icon className="size-5" aria-hidden /></span>
      </div>
      {(trend || hint) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span className={cn('inline-flex items-center gap-1 font-semibold', trend.up ? 'text-success-ink' : 'text-danger-ink')}>
              {trend.up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
              {trend.value}
            </span>
          )}
          {hint && <span className="text-muted">{hint}</span>}
        </div>
      )}
    </Card>
  )
}
