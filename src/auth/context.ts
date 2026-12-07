import { createContext, use } from 'react'
import type { UserRead } from '../api/types'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'error'

export type AuthContextValue = {
  status: AuthStatus
  user: UserRead | null
  /** Set when status is 'error' (e.g. backend unreachable during session restore). */
  error: unknown
  retry: () => void
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  logoutEverywhere: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Only allow redirects to paths on this site (no //evil.com). */
export function safeNext(next: string | null | undefined): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) return next
  return '/'
}
