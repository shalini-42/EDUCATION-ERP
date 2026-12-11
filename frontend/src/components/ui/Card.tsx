import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { toneClass, type Tone } from '@/lib/tones'

export function Card({ className, tone = 'white', ...props }: HTMLAttributes<HTMLDivElement> & { tone?: Tone }) {
  return <div className={cn('surface', toneClass(tone), className)} {...props} />
}
