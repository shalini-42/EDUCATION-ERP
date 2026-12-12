import type { ReactNode } from 'react'
import { Logo } from '@/components/common/Logo'

export function AuthLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="grid min-h-screen bg-page lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-[linear-gradient(160deg,#dbe6fd_0%,#ece4fd_100%)] p-10 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -right-24 -top-24 size-96 rounded-full bg-royal-bright/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-20 size-96 rounded-full bg-[#c9b8ff]/40 blur-3xl" />
        <Logo />
        <div className="relative max-w-md">
          <p className="text-4xl font-extrabold leading-tight tracking-tight text-royal-deep">Smart School Management. Simplified.</p>
          <p className="mt-4 text-muted">Admissions, attendance, exams, fees and communication, together in one place for Indian schools.</p>
        </div>
        <p className="relative text-xs text-muted">© 2026 EDUCORE ERP</p>
      </aside>
      <main className="flex items-center justify-center p-5 sm:p-8">
        <div className={wide ? 'w-full max-w-2xl' : 'w-full max-w-md'}>
          <div className="mb-6 lg:hidden"><Logo /></div>
          <div className="surface p-6 sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  )
}
