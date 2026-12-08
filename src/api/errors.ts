import type { ErrorDetail } from './types'

/** Every failed API call throws one of these. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ErrorDetail[]
  /** Seconds to wait before retrying, from the Retry-After header (sent with 429). */
  readonly retryAfter: number | null

  constructor(
    status: number,
    code: string,
    message: string,
    details: ErrorDetail[] = [],
    retryAfter: number | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.retryAfter = retryAfter
  }

  get isNotFound() {
    return this.status === 404
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError
}

/** A message that is safe to show to the user for any thrown value. */
export function errorMessage(err: unknown): string {
  if (isApiError(err)) {
    return err.status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message
  }
  return 'Something went wrong. Please try again.'
}
