import { Link } from 'react-router'
import { buttonClass } from '../components/buttonClass'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function NotFoundPage({ what = 'page' }: { what?: string }) {
  useDocumentTitle('Not found')
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-fg-muted">404</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">This {what} doesn't exist</h1>
      <p className="mt-3 text-fg-muted">It may have been deleted, or the link may be wrong.</p>
      <Link to="/" className={buttonClass('primary', 'mt-8')}>
        Go to the home page
      </Link>
    </div>
  )
}
