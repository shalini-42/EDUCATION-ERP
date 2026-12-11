import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function NotFoundPage() {
  return (
    <main id="main-content" className="grid min-h-screen place-items-center bg-ice p-6">
      <div className="flex max-w-sm flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-sky-soft text-royal-ink"><SearchX className="size-6" aria-hidden /></span>
        <h1 className="mt-4 text-xl font-extrabold text-royal-deep">Page not found</h1>
        <p className="mt-1 text-sm text-muted">The page you are looking for does not exist or has moved.</p>
        <Link to="/dashboard" className="mt-5"><Button>Go to dashboard</Button></Link>
      </div>
    </main>
  )
}
