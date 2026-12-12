import { lazy, Suspense } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { DashboardSkeleton } from '@/components/ui/Skeleton'
import { RoleDashboard } from './RoleDashboard'

// Chart-heavy dashboards load on demand.
const AdminDashboard = lazy(() => import('./AdminDashboard').then((m) => ({ default: m.AdminDashboard })))
const PlatformDashboard = lazy(() => import('@/features/super-admin/PlatformPages').then((m) => ({ default: m.PlatformDashboard })))

export function DashboardPage() {
  const { user } = useAuth()
  const fallback = <DashboardSkeleton />
  if (user?.role === 'institution_admin' || user?.role === 'principal') return <Suspense fallback={fallback}><AdminDashboard /></Suspense>
  if (user?.role === 'super_admin') return <Suspense fallback={fallback}><PlatformDashboard /></Suspense>
  return <RoleDashboard />
}
