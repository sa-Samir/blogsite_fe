import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { forgetTokens, storeTokens } from '../api/client'
import { authApi, usersApi } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'
import { getRefreshToken, handleExternalChange, hasSession, REFRESH_KEY, subscribe } from '../api/tokenStore'
import { AuthContext, type AuthContextValue } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const loggedIn = useSyncExternalStore(subscribe, hasSession, hasSession)

  // Restores the session on load too: /users/me needs auth, so the client
  // refreshes first when there is only a refresh token.
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => usersApi.me(signal),
    enabled: loggedIn,
    staleTime: 5 * 60_000,
  })

  // When the session ends (logout, failed refresh, another tab), drop all
  // cached data so private posts never linger.
  const wasLoggedIn = useRef(loggedIn)
  useEffect(() => {
    if (wasLoggedIn.current && !loggedIn) queryClient.clear()
    wasLoggedIn.current = loggedIn
  }, [loggedIn, queryClient])

  // Follow logins and logouts that happen in other tabs.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== REFRESH_KEY && event.key !== null) return
      const wasLoggedOut = event.oldValue === null
      handleExternalChange(event.key === null ? null : event.newValue)
      if (wasLoggedOut && event.newValue) void queryClient.invalidateQueries({ queryKey: queryKeys.me })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [queryClient])

  const login = useCallback(
    async (username: string, password: string) => {
      const token = await authApi.login(username, password)
      storeTokens(token)
      await queryClient.fetchQuery({ queryKey: queryKeys.me, queryFn: () => usersApi.me() })
      // Post pages look different when logged in (authors see their drafts).
      void queryClient.invalidateQueries({ queryKey: queryKeys.allPost })
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken()
    forgetTokens()
    if (refreshToken) await authApi.logout(refreshToken).catch(() => undefined)
  }, [])

  const logoutEverywhere = useCallback(async () => {
    await authApi.logoutAll()
    forgetTokens()
  }, [])

  const { data: user, isError, error, refetch } = me
  const value = useMemo<AuthContextValue>(() => {
    let status: AuthContextValue['status']
    if (!loggedIn) status = 'anonymous'
    else if (user) status = 'authenticated'
    else if (isError) status = 'error'
    else status = 'loading'
    return {
      status,
      user: loggedIn ? (user ?? null) : null,
      error,
      retry: () => void refetch(),
      login,
      logout,
      logoutEverywhere,
    }
  }, [loggedIn, user, isError, error, refetch, login, logout, logoutEverywhere])

  return <AuthContext value={value}>{children}</AuthContext>
}
