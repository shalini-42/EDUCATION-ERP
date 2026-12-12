
import { useState } from 'react'
import { Outlet, useLocation, useNavigation } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'

/** One pastel accent per module. Panels, table headers and row hovers inside <main> pick it up. */
const accents: Record<string, string> = {
  dashboard: 'primary', profile: 'primary', students: 'primary', children: 'primary', settings: 'primary',
  admissions: 'pink', parents: 'lavender', staff: 'lavender', hr: 'lavender', payroll: 'lavender', communication: 'lavender',
  classes: 'mint', academics: 'mint', attendance: 'mint', homework: 'mint', timetable: 'mint',
  fees: 'peach', certificates: 'peach', hostel: 'peach',
  examinations: 'indigo',
  library: 'aqua', reports: 'aqua', transport: 'aqua',
  institutions: 'primary', plans: 'lavender', 'platform-analytics': 'aqua', 'platform-settings': 'primary',
}
const accentFor = (pathname: string) => accents[pathname.split('/')[1] ?? ''] ?? 'blue'

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('educore.ui.sidebar') === 'collapsed' } catch { return false }
  })
  const toggleCollapsed = () => setCollapsed((c) => {
    try { localStorage.setItem('educore.ui.sidebar', c ? 'open' : 'collapsed') } catch { /* preference not saved */ }
    return !c
  })
  const { pathname } = useLocation()
  const navigating = useNavigation().state === 'loading'

  return (
    <div className={`min-h-screen w-full min-w-0 ${pathname === '/dashboard' ? 'bg-dash' : 'bg-page'} bg-[radial-gradient(900px_420px_at_90%_-8%,#e2dcfd,transparent_65%)] print:bg-none`}>
      <a
        href="#main-content"
        className="sr-only z-[120] rounded-xl bg-header px-4 py-2 text-sm font-semibold text-royal-ink shadow-card focus:not-sr-only focus:fixed focus:left-4 focus:top-[4.5rem]"
      >
        Skip to main content
      </a>

      {navigating && (
        <div role="progressbar" aria-label="Loading page" className="fixed inset-x-0 top-0 z-[130] h-1 overflow-hidden bg-royal/10 print:hidden">
          <div className="h-full w-full bg-royal" style={{ animation: 'route-progress 1.2s ease-out forwards' }} />
        </div>
      )}

      <AppSidebar
        mobileOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />

      <div className={`w-full min-w-0 transition-[padding] duration-300 print:pl-0 ${collapsed ? 'lg:pl-20' : 'lg:pl-72'}`}>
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
