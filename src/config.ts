/**
 * App settings from environment variables (see .env.example).
 *
 * Only variables starting with VITE_ reach the browser, and they are baked in
 * at build time: change them, then restart `npm run dev` or rebuild. Never put
 * secrets in them.
 */

export type AppConfig = {
  /** Site name in the header, footer and browser tab. */
  appName: string
  /** Where API calls go: a path on this site (proxied in dev) or a full URL. No trailing slash. */
  apiBaseUrl: string
  /** Posts per page on lists (the API allows 1–100). */
  pageSize: number
  /** Refresh the access token this many seconds before it expires. */
  tokenRefreshLeewaySeconds: number
}

type Env = Record<string, string | boolean | undefined>

export const DEFAULTS: AppConfig = {
  appName: 'Blog',
  apiBaseUrl: '/api/v1',
  pageSize: 10,
  tokenRefreshLeewaySeconds: 60,
}

export function readConfig(env: Env): AppConfig {
  const problems: string[] = []

  const str = (key: string) => {
    const value = env[key]
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
  }

  const int = (key: string, fallback: number, min: number, max: number) => {
    const raw = str(key)
    if (raw === undefined) return fallback
    const n = Number(raw)
    if (!Number.isInteger(n) || n < min || n > max) {
      problems.push(`${key} must be a whole number from ${min} to ${max} (got "${raw}")`)
      return fallback
    }
    return n
  }

  const apiBaseUrl = (str('VITE_API_BASE_URL') ?? DEFAULTS.apiBaseUrl).replace(/\/+$/, '')
  if (!apiBaseUrl.startsWith('/') && !/^https?:\/\/[^/]+/i.test(apiBaseUrl)) {
    problems.push(`VITE_API_BASE_URL must start with "/" or "http(s)://" (got "${apiBaseUrl}")`)
  }

  const config: AppConfig = {
    appName: str('VITE_APP_NAME') ?? DEFAULTS.appName,
    apiBaseUrl,
    pageSize: int('VITE_PAGE_SIZE', DEFAULTS.pageSize, 1, 100),
    tokenRefreshLeewaySeconds: int('VITE_TOKEN_REFRESH_LEEWAY_SECONDS', DEFAULTS.tokenRefreshLeewaySeconds, 0, 1500),
  }

  if (problems.length) throw new Error(`Invalid environment configuration:\n- ${problems.join('\n- ')}`)
  return config
}

export const config: AppConfig = readConfig(import.meta.env)
