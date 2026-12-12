import { Download, Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

export function SearchInput({ value, onChange, placeholder = 'Search' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-10 w-full rounded-xl border border-[#bdcae6] bg-field pl-10 pr-3 text-sm placeholder:text-muted/70 focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15" />
    </div>
  )
}

export function FilterDropdown({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
      className="h-10 rounded-xl border border-[#bdcae6] bg-field px-3 text-sm font-medium text-ink focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15">
      <option value="">{label}: all</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

export function ExportButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <Button variant="secondary" onClick={onClick} disabled={disabled}><Download className="size-4" /> Export CSV</Button>
}

export function Tabs({ tabs, value, onChange }: { tabs: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto rounded-xl bg-[var(--tone-bg)] p-1 ring-1 ring-inset ring-line">
      {tabs.map((t) => (
        <button key={t.value} role="tab" type="button" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn('whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-all', value === t.value ? 'bg-royal text-white shadow-[var(--shadow-glow)]' : 'text-muted hover:bg-white/70 hover:text-royal-ink')}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 border-b border-line bg-[color-mix(in_srgb,var(--tone-icon)_5%,transparent)] p-4">{children}</div>
}

export function Avatar({ name, src, size = 'md' }: { name: string; src?: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const dim = size === 'sm' ? 'size-8 text-xs' : size === 'lg' ? 'size-20 text-2xl' : 'size-10 text-sm'
  return src
    ? <img src={src} alt={name} className={cn('shrink-0 rounded-xl object-cover', dim)} />
    : <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-xl bg-sky-deep font-bold text-royal-ink', dim)}>{initials}</span>
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-1.5">
            {it.to ? <Link to={it.to} className="hover:text-royal-ink">{it.label}</Link> : <span className="font-semibold text-ink">{it.label}</span>}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
