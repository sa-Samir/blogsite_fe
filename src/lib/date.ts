/**
 * The backend sends UTC timestamps without a timezone suffix
 * ("2026-12-03T05:56:38.283349"). `new Date()` would read those as local
 * time, so add "Z" when no offset is present.
 */
export function parseApiDate(value: string): Date {
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
  return new Date(hasZone ? value : `${value}Z`)
}

export function formatDate(value: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parseApiDate(value))
}

export function formatDateTime(value: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(parseApiDate(value))
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
]

/** "3 hours ago"; older than a week falls back to the date. */
export function formatRelative(value: string, now = new Date(), locale?: string): string {
  const seconds = (parseApiDate(value).getTime() - now.getTime()) / 1000
  const abs = Math.abs(seconds)
  if (abs < 60) return 'just now'
  if (abs >= 7 * 24 * 3600) return formatDate(value, locale)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  for (const [unit, size] of UNITS) {
    if (abs >= size) return rtf.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

/** True when the post was edited noticeably after it was created. */
export function wasEdited(createdAt: string, updatedAt: string): boolean {
  return parseApiDate(updatedAt).getTime() - parseApiDate(createdAt).getTime() > 60_000
}
