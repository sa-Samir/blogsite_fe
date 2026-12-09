/** Minutes to read at ~200 words per minute, at least 1. */
export function readingMinutes(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}
