import { Navigate, Outlet } from 'react-router-dom'
import type { Role } from '@/types/roles'
import { useAuth } from './AuthContext'

/** Demo route guard: it hides pages from other roles in the UI only. It is not real access control. */
export function RequireRole({ allow }: { allow: Role[] }) {
  const { user } = useAuth()
  if (!user || !allow.includes(user.role)) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
