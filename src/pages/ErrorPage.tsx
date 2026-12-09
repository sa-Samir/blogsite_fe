import { Link, isRouteErrorResponse, useRouteError } from 'react-router'
import { buttonClass } from '../components/buttonClass'
import { NotFoundPage } from './NotFoundPage'

/** Shown by the router when rendering a page throws. */
export function ErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  console.error(error)
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-fg-muted">An unexpected error happened. Reloading the page usually helps.</p>
      <div className="mt-6 flex justify-center gap-2">
        <button className={buttonClass('primary')} onClick={() => window.location.reload()}>
          Reload
        </button>
        <Link to="/" className={buttonClass('secondary')} reloadDocument>
          Home
        </Link>
      </div>
    </div>
  )
}
