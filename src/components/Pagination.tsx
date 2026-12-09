import { Link, useLocation } from 'react-router'

type Props = { page: number; total: number; pageSize: number }

/** Prev / "Page X of Y" / Next. The page number lives in `?page=`. */
export function Pagination({ page, total, pageSize }: Props) {
  const location = useLocation()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null

  const href = (p: number) => {
    const params = new URLSearchParams(location.search)
    if (p === 1) params.delete('page')
    else params.set('page', String(p))
    const qs = params.toString()
    return `${location.pathname}${qs ? `?${qs}` : ''}`
  }

  const linkClass = 'rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-raised'
  const disabledClass = 'rounded-lg border border-line px-4 py-2 text-sm text-fg-subtle'

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between">
      {page > 1 ? (
        <Link to={href(page - 1)} className={linkClass} rel="prev">
          ← Newer
        </Link>
      ) : (
        <span className={disabledClass}>← Newer</span>
      )}
      <span className="text-sm text-fg-muted">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link to={href(page + 1)} className={linkClass} rel="next">
          Older →
        </Link>
      ) : (
        <span className={disabledClass}>Older →</span>
      )}
    </nav>
  )
}
