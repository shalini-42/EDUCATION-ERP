import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, SearchX } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  /** Provide to make the column sortable. */
  sortValue?: (row: T) => string | number
  className?: string
}

interface DataTableProps<T extends { id: string }> {
  rows: T[]
  columns: Column<T>[]
  pageSize?: number
  onRowClick?: (row: T) => void
  selectable?: boolean
  selected?: string[]
  onSelectedChange?: (ids: string[]) => void
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  caption: string
}

export function DataTable<T extends { id: string }>({ rows, columns, pageSize = 8, onRowClick, selectable, selected = [], onSelectedChange, emptyTitle = 'No records found', emptyDescription = 'Try changing your search or filters.', emptyAction, caption }: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const [page, setPage] = useState(1)

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort?.key)
    if (!col?.sortValue || !sort) return rows
    const get = col.sortValue
    return [...rows].sort((a, b) => {
      const x = get(a), y = get(b)
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true })
      return sort.dir === 'asc' ? r : -r
    })
  }, [rows, columns, sort])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages)
  const visible = sorted.slice((current - 1) * pageSize, current * pageSize)
  const allOnPage = visible.length > 0 && visible.every((r) => selected.includes(r.id))

  const toggleSort = (key: string) => {
    setSort((s) => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }))
  }

  if (rows.length === 0) return <EmptyState icon={SearchX} title={emptyTitle} description={emptyDescription} action={emptyAction} />

  return (
    <div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`${caption}, scrollable`}>
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-ice/70 text-xs font-semibold text-muted">
              {selectable && (
                <th scope="col" className="w-10 px-4 py-3">
                  <input type="checkbox" aria-label="Select all on this page" checked={allOnPage} className="size-4 accent-royal"
                    onChange={() => onSelectedChange?.(allOnPage ? selected.filter((id) => !visible.some((r) => r.id === id)) : [...new Set([...selected, ...visible.map((r) => r.id)])])} />
                </th>
              )}
              {columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={cn('px-4 py-3', c.className)}>
                  {c.sortValue ? (
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 hover:text-royal">
                      {c.header}
                      {sort?.key === c.key ? (sort.dir === 'asc' ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />) : <ChevronsUpDown className="size-3.5 opacity-50" />}
                    </button>
                  ) : c.header || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((row) => (
              <tr key={row.id} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn('transition-colors hover:bg-ice/60', onRowClick && 'cursor-pointer')}>
                {selectable && (
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" aria-label="Select row" checked={selected.includes(row.id)} className="size-4 accent-royal"
                      onChange={() => onSelectedChange?.(selected.includes(row.id) ? selected.filter((id) => id !== row.id) : [...selected, row.id])} />
                  </td>
                )}
                {columns.map((c) => <td key={c.key} className={cn('px-4 py-3', c.className)}>{c.render(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col items-center justify-between gap-2 border-t border-line px-4 py-3 text-sm text-muted sm:flex-row">
        <p>Showing {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, sorted.length)} of {sorted.length}</p>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft className="size-4" /></Button>
          <span className="px-2 font-semibold text-ink">Page {current} of {pages}</span>
          <Button size="icon" variant="ghost" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight className="size-4" /></Button>
        </div>
      </div>
    </div>
  )
}
