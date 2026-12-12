import { LibrarySummary } from '@/features/summaries/ModuleSummaries'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Tabs } from '@/components/common/Controls'
import { CatalogTab } from './CatalogTab'
import { IssueTab, LibraryReportsTab, MemberRecordsTab, OverdueTab } from './CirculationTabs'

export function LibraryPage() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') ?? 'catalog')
  useEffect(() => { setTab(params.get('tab') ?? 'catalog') }, [params])
  return (
    <>
      <PageHeader title="Library" description="Catalog, issue and return, overdue books and student borrowing records." />
      <LibrarySummary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'catalog', label: 'Book catalog' }, { value: 'issue', label: 'Issue and return' }, { value: 'overdue', label: 'Overdue' }, { value: 'members', label: 'Student records' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'catalog' && <CatalogTab />}
      {tab === 'issue' && <IssueTab />}
      {tab === 'overdue' && <OverdueTab />}
      {tab === 'members' && <MemberRecordsTab />}
      {tab === 'reports' && <LibraryReportsTab />}
    </>
  )
}
