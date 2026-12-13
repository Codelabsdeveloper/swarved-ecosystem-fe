import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '@/api/instance'
import { hasGrant } from '@/domain/permissions'
import type { Permission, SessionUser } from '@/domain/types'

const SESSION_KEY = 'swarved-setu.session'

interface AuthState {
  ready: boolean
  user: SessionUser | null
  grants: Permission[]
  can: (permission: Permission) => boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<SessionUser | null>(null)
  const [grants, setGrants] = useState<Permission[]>([])

  const apply = useCallback((session: { user: SessionUser; grants: Permission[] } | null) => {
    if (!session) {
      sessionStorage.removeItem(SESSION_KEY)
      setUser(null)
      setGrants([])
      return
    }
    sessionStorage.setItem(SESSION_KEY, session.user.id)
    setUser(session.user)
    setGrants(session.grants)
  }, [])

  useEffect(() => {
    const id = sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      setReady(true)
      return
    }
    api.restore(id).then(apply).finally(() => setReady(true))
  }, [apply])

  const value = useMemo<AuthState>(() => ({
    ready,
    user,
    grants,
    can: (permission) => (user ? hasGrant(user.role, grants, permission) : false),
    login: async (email, password) => {
      apply(await api.login(email, password))
    },
    logout: () => apply(null),
    refresh: async () => {
      if (!user) return
      apply(await api.restore(user.id))
    },
  }), [apply, grants, ready, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
