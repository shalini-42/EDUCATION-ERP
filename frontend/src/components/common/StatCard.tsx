import type { LucideIcon } from 'lucide-react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { toneFor, type Tone } from '@/lib/tones'
import { cn } from '@/lib/utils'

export interface StatCardProps {
  label: string
  value: string
  icon: LucideIcon
  trend?: { value: string; up: boolean }
  hint?: string
  tone?: Tone
}

export function StatCard({ label, value, icon: Icon, trend, hint, tone }: StatCardProps) {
  return (
    <Card tone={tone ?? toneFor(label)} className="relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <span aria-hidden className="absolute -bottom-10 -right-8 size-28 rounded-full bg-[var(--tone-icon)] opacity-10" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{value}</p>
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--tone-icon)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_6px_14px_-6px_var(--tone-icon)]"><Icon className="size-5" aria-hidden /></span>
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
