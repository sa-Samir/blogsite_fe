/**
 * Where tokens live.
 *
 * - The access token is kept in memory only (lost on reload, on purpose).
 * - The refresh token is kept in localStorage so a reload can restore the
 *   session through /auth/refresh. localStorage is shared by all tabs, so it
 *   is also how tabs see each other's logins and logouts.
 */

export const REFRESH_KEY = 'blog.refreshToken'

let accessToken: string | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function getAccessToken() {
  return accessToken
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

export function hasSession() {
  return getRefreshToken() !== null
}

export function setTokens(access: string, refresh: string) {
  accessToken = access
  localStorage.setItem(REFRESH_KEY, refresh)
  emit()
}

export function clearTokens() {
  const had = accessToken !== null || getRefreshToken() !== null
  accessToken = null
  localStorage.removeItem(REFRESH_KEY)
  if (had) emit()
}

/** Called when another tab removed or replaced the refresh token. */
export function handleExternalChange(newRefreshToken: string | null) {
  if (newRefreshToken === null) accessToken = null
  emit()
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
