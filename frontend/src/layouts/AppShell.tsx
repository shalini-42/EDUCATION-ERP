
import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'

/** One pastel accent per module. Panels, table headers and row hovers inside <main> pick it up. */
const accents: Record<string, string> = {
  dashboard: 'blue', students: 'blue', admissions: 'blue', parents: 'blue', children: 'blue', profile: 'blue',
  staff: 'purple', hr: 'purple', payroll: 'purple', examinations: 'purple',
  classes: 'green', academics: 'green', library: 'green', homework: 'green',
  attendance: 'cyan', timetable: 'cyan', transport: 'cyan',
  fees: 'orange', certificates: 'yellow', hostel: 'yellow', communication: 'pink',
  reports: 'gray', settings: 'gray',
  institutions: 'blue', plans: 'purple', 'platform-analytics': 'green', 'platform-settings': 'gray',
}
const accentFor = (pathname: string) => accents[pathname.split('/')[1] ?? ''] ?? 'blue'

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen w-full min-w-0 bg-page bg-[radial-gradient(900px_420px_at_90%_-8%,#e4ecff,transparent_65%)]">
      <a
        href="#main-content"
        className="sr-only z-[120] rounded-xl bg-white px-4 py-2 text-sm font-semibold text-royal-ink shadow-card focus:not-sr-only focus:fixed focus:left-4 focus:top-[4.5rem]"
      >
        Skip to main content
      </a>

      <AppSidebar
        mobileOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="w-full min-w-0 lg:pl-72 print:pl-0">
        <AppHeader onMenu={() => setMenuOpen(true)} />

        <main
          id="main-content"
          data-accent={accentFor(pathname)}
          tabIndex={-1}
          className="w-full min-w-0 space-y-6 p-4 focus:outline-none sm:p-6"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
