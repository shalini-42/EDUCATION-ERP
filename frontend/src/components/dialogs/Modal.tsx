import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ModalProps { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; size?: 'sm' | 'md' | 'lg'; footer?: ReactNode }

export function Modal({ open, onClose, title, description, children, size = 'md', footer }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  // Keep the latest onClose without re-running the open/focus effect on every parent render.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []).filter((el) => el.offsetParent !== null || el === document.activeElement)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return closeRef.current()
      if (e.key !== 'Tab') return
      // Keep keyboard focus inside the dialog.
      const items = focusable()
      if (items.length === 0) { e.preventDefault(); return }
      const first = items[0], last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === panel.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus() }
      else if (!panel.current?.contains(active)) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; previous?.focus() }
  }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4">
      <div className="animate-fade absolute inset-0 bg-royal-deep/45 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn('animate-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-ice shadow-[var(--shadow-lift)] focus:outline-none sm:rounded-3xl', size === 'sm' && 'sm:max-w-md', size === 'md' && 'sm:max-w-2xl', size === 'lg' && 'sm:max-w-4xl')}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line bg-gradient-to-r from-tint-primary to-tint-secondary px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-royal-deep">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-sky-soft hover:text-royal-ink"><X className="size-5" /></button>
        </header>
        <div className="modal-body overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-tint-primary px-6 py-4">{footer}</footer>}
      </div>
    </div>
  )
}
