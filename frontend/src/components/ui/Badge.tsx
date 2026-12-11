import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const badge = cva('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', {
  variants: {
    tone: {
      neutral: 'bg-sky-soft text-royal-ink',
      success: 'bg-[#e0f5ea] text-success-ink',
      warning: 'bg-[#fdefd6] text-warning-ink',
      danger: 'bg-[#fde7e7] text-danger-ink',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

export function StatusBadge({ className, tone, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...props} />
}
