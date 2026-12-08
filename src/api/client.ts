/**
 * The one place that talks to the backend.
 *
 * - Adds `Authorization: Bearer <access token>` when we have one.
 * - Returns `body.data` on success and throws an ApiError otherwise.
 * - On a 401 it refreshes the tokens once and retries the request once.
 *
 * Refresh tokens rotate and each one works only once: sending a used one makes
 * the server end the whole session. So:
 * - Within a tab, only one refresh runs at a time; everyone waits on it.
 * - Across tabs, a Web Lock makes tabs take turns, and each tab reads the
 *   newest refresh token from localStorage *inside* the lock, so it never
 *   sends one another tab has already used.
 */
import { config } from '../config'
import { ApiError } from './errors'
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './tokenStore'
import type { Token } from './types'

export const API_BASE = config.apiBaseUrl

/** How long before expiry to refresh in the background. */
const PROACTIVE_REFRESH_MS = config.tokenRefreshLeewaySeconds * 1000

type Auth = 'none' | 'optional' | 'required'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined>
  /** none: never send a token. optional: send it if we have one. required: refresh first if needed. */
  auth?: Auth
  signal?: AbortSignal
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = 'none' } = options

  if (auth === 'required' && !getAccessToken() && getRefreshToken()) {
    // e.g. right after a page reload: we have a refresh token but no access token yet.
    await refreshTokens()
  }

  const sentWith = getAccessToken()
  let response = await send(path, options)

  if (response.status === 401 && auth !== 'none' && getRefreshToken()) {
    // If someone else refreshed while this request was out, just use the new token.
    const current = getAccessToken()
    const refreshed = (current !== null && current !== sentWith) || (await refreshTokens())
    if (refreshed) response = await send(path, options)
  }

  return parse<T>(response)
}

async function send(path: string, { method = 'GET', body, query, auth = 'none', signal }: RequestOptions) {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getAccessToken()
  if (auth !== 'none' && token) headers.Authorization = `Bearer ${token}`

  try {
    return await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'network_error', 'Could not reach the server. Check your connection and try again.')
  }
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  let url = `${API_BASE}${path}`
  if (query) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }
    const qs = params.toString()
    if (qs) url += `?${qs}`
  }
  return url
}

async function parse<T>(response: Response): Promise<T> {
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    // Not JSON (e.g. the dev proxy can't reach the backend).
  }

  if (response.ok) return (body as { data: T } | null)?.data as T

  const err = body as { message?: string; error?: { code?: string; details?: ApiError['details'] } } | null
  throw new ApiError(
    response.status,
    err?.error?.code ?? (response.status >= 500 ? 'internal_error' : 'unknown_error'),
    err?.message ?? (response.status >= 500 ? 'Something went wrong on our side.' : `Request failed (${response.status})`),
    err?.error?.details ?? [],
    parseRetryAfter(response.headers.get('Retry-After')),
  )
}

/** Retry-After is seconds (what this backend sends) or an HTTP date. */
function parseRetryAfter(value: string | null): number | null {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return seconds
  const date = Date.parse(value)
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1000))
}

// ---------------------------------------------------------------------------
// Tokens and refresh

let refreshTimer: ReturnType<typeof setTimeout> | undefined
let refreshInFlight: Promise<boolean> | null = null

/** Save tokens from /auth/login or /auth/refresh and schedule the next refresh. */
export function storeTokens(token: Token) {
  setTokens(token.access_token, token.refresh_token)
  clearTimeout(refreshTimer)
  const delay = Math.max(token.expires_in * 1000 - PROACTIVE_REFRESH_MS, 5_000)
  refreshTimer = setTimeout(() => {
    void refreshTokens().catch(() => {
      // Offline: the next request will try again.
    })
  }, delay)
}

export function forgetTokens() {
  clearTimeout(refreshTimer)
  clearTokens()
}

/**
 * Get a new access token. Resolves true on success, false if the session is
 * over (tokens are cleared). Throws ApiError on network failure, keeping the
 * tokens so a later attempt can succeed.
 */
export function refreshTokens(): Promise<boolean> {
  refreshInFlight ??= withCrossTabLock(doRefresh).finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

async function doRefresh(): Promise<boolean> {
  // Read inside the lock: another tab may have just rotated it.
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  const response = await send('/auth/refresh', { method: 'POST', body: { refresh_token: refreshToken } })
  if (response.ok) {
    storeTokens(await parse<Token>(response))
    return true
  }
  if (response.status === 401 || response.status === 400 || response.status === 422) {
    // Only clear if no other tab replaced the token meanwhile.
    if (getRefreshToken() === refreshToken) forgetTokens()
    return false
  }
  return parse<never>(response) // throws ApiError for 5xx etc.
}

function withCrossTabLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('blog-auth-refresh', fn)
  }
  return fn()
}
