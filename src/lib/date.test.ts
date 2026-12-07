import { describe, expect, it } from 'vitest'
import { formatRelative, parseApiDate, wasEdited } from './date'

describe('dates', () => {
  it('reads timestamps without a zone as UTC', () => {
    expect(parseApiDate('2026-12-03T05:56:38.283349').toISOString()).toBe('2026-12-03T05:56:38.283Z')
  })

  it('keeps explicit zones', () => {
    expect(parseApiDate('2026-12-03T05:56:38Z').toISOString()).toBe('2026-12-03T05:56:38.000Z')
    expect(parseApiDate('2026-12-03T07:56:38+02:00').toISOString()).toBe('2026-12-03T05:56:38.000Z')
  })

  it('formats relative times', () => {
    const now = new Date('2026-12-03T08:00:00Z')
    expect(formatRelative('2026-12-03T07:59:30', now, 'en')).toBe('just now')
    expect(formatRelative('2026-12-03T05:00:00', now, 'en')).toBe('3 hours ago')
    expect(formatRelative('2026-12-02T08:00:00', now, 'en')).toBe('yesterday')
  })

  it('detects edits', () => {
    expect(wasEdited('2026-12-03T05:00:00', '2026-12-03T05:00:00.5')).toBe(false)
    expect(wasEdited('2026-12-03T05:00:00', '2026-12-03T06:00:00')).toBe(true)
  })
})
