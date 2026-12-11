import type { ReactNode } from 'react'
import { Card } from '@/components/ui/Card'
import type { Tone } from '@/lib/tones'

export function ChartCard({ title, subtitle, action, children, className, tone = 'white' }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string; tone?: Tone }) {
  return (
    <Card tone={tone} className={className}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="text-base font-bold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5 pt-4">{children}</div>
    </Card>
  )
}
