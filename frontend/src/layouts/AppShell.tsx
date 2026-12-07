
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen w-full min-w-0 bg-[radial-gradient(1100px_520px_at_85%_-10%,var(--color-sky-deep),transparent_60%)]">
      <a
        href="#main-content"
        className="sr-only z-[120] rounded-xl bg-white px-4 py-2 text-sm font-semibold text-royal shadow-card focus:not-sr-only focus:fixed focus:left-4 focus:top-[4.5rem]"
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
          tabIndex={-1}
          className="w-full min-w-0 space-y-6 p-4 focus:outline-none sm:p-6"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
