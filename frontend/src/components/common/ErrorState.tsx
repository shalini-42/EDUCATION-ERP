import { TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

/** Shown when a page fails to render or a code chunk fails to load. Never leaves a blank screen. */
export function ErrorState({ title = 'Something went wrong', message, onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  const resetData = () => {
    Object.keys(localStorage).filter((k) => k.startsWith('educore.demo.') && k !== 'educore.demo.role').forEach((k) => localStorage.removeItem(k))
    window.location.assign('/dashboard')
  }
  return (
    <main id="main-content" role="alert" className="grid min-h-[60vh] place-items-center p-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-danger/10 text-danger-ink"><TriangleAlert className="size-6" aria-hidden /></span>
        <h1 className="mt-4 text-xl font-extrabold text-royal-deep">{title}</h1>
        <p className="mt-1 text-sm text-muted">{message ?? 'This page could not be shown. Reloading usually fixes it. If it keeps happening, the demo data saved in this browser may be damaged, and resetting it restores the samples.'}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button onClick={onRetry ?? (() => window.location.reload())}>Reload page</Button>
          <Button variant="secondary" onClick={resetData}>Reset demo data</Button>
        </div>
      </div>
    </main>
  )
}

export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return <ErrorState title={notFound ? 'Page not found' : 'Something went wrong'} />
}
