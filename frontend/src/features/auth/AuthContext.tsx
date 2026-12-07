import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { DemoUser, Role } from '@/types/roles'
import { demoUsers } from '@/mocks/users'

/** DEMO AUTHENTICATION ONLY. The role is kept in localStorage; there is no real security. */
const KEY = 'educore.demo.role'

interface AuthState {
  user: DemoUser | null
  signInAs: (role: Role) => void
  signOut: () => void
}

const AuthContext = createContext<AuthState | null>(null)

function readStoredUser(): DemoUser | null {
  try {
    const role = localStorage.getItem(KEY) as Role | null
    return role && role in demoUsers ? demoUsers[role] : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(readStoredUser)

  const signInAs = useCallback((role: Role) => {
    try { localStorage.setItem(KEY, role) } catch { /* storage unavailable: session stays in memory */ }
    setUser(demoUsers[role])
  }, [])

  const signOut = useCallback(() => {
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, signInAs, signOut }), [user, signInAs, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
