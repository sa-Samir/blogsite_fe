export function excerpt(content: string, max = 280) {
  const text = content.trim()
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text
}
