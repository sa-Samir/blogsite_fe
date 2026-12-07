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

  const linkClass = 'rounded-md px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200/60'
  const disabledClass = 'rounded-md px-3 py-1.5 text-sm text-stone-400'

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between">
      {page > 1 ? (
        <Link to={href(page - 1)} className={linkClass} rel="prev">
          ← Newer
        </Link>
      ) : (
        <span className={disabledClass}>← Newer</span>
      )}
      <span className="text-sm text-stone-600">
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
