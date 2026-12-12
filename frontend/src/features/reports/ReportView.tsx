import type { ReactNode } from 'react'
import { Printer } from 'lucide-react'
import { ExportButton, Toolbar } from '@/components/common/Controls'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'

export interface ReportViewProps<T extends { id: string }> {
  title: string
  description: string
  stats: { label: string; value: string }[]
  columns: Column<T>[]
  rows: T[]
  csvName: string
  csv: Record<string, string | number>[]
  extra?: ReactNode
  controls?: ReactNode
}

/** Shared layout: headline figures, a sortable table, CSV export and print. */
export function ReportView<T extends { id: string }>({ title, description, stats, columns, rows, csvName, csv, extra, controls }: ReportViewProps<T>) {
  return (
    <div className="space-y-4">
      <div><h2 className="text-lg font-extrabold text-royal-deep">{title}</h2><p className="text-sm text-muted">{description}</p></div>
      {controls}
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s, i) => <div key={s.label} className={`surface p-4 ${['tone-blue', 'tone-purple', 'tone-green', 'tone-orange'][i % 4]}`}><dt className="text-xs text-muted">{s.label}</dt><dd className="mt-1 text-xl font-extrabold text-ink">{s.value}</dd></div>)}</dl>
      {extra}
      <Card>
        <Toolbar><span className="mr-auto text-sm text-muted">{rows.length} row{rows.length === 1 ? '' : 's'}</span><span className="flex gap-2 print:hidden"><ExportButton disabled={!csv.length} onClick={() => downloadCsv(csvName, csv)} /><Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" /> Print</Button></span></Toolbar>
        <DataTable caption={title} rows={rows} columns={columns} pageSize={12} />
      </Card>
    </div>
  )
}
