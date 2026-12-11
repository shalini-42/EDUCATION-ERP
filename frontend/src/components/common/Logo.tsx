import { GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={cn('grid size-10 place-items-center rounded-xl text-white', light ? 'bg-white/15 ring-1 ring-white/30' : 'gloss')}>
        <GraduationCap className="size-5" aria-hidden />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className={cn('block text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-royal-deep')}>EDUCORE</span>
          <span className={cn('block pt-1 text-[11px] font-semibold tracking-[0.18em]', light ? 'text-white/80' : 'text-royal-ink')}>ERP</span>
        </span>
      )}
    </div>
  )
}
