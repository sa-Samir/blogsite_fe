import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { PageLoader } from '../components/ui'
import { safeNext, useAuth } from './context'

/** Route guard: sends anonymous users to /login?next=<where they were going>. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading' || status === 'error') return <PageLoader />
  if (status === 'anonymous') {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }
  return <Outlet />
}

/**
 * For /login and /register: once the user is logged in (including right after
 * submitting the form) send them on to `?next=` or home.
 */
export function RedirectIfAuthenticated() {
  const { status } = useAuth()
  const [params] = useSearchParams()
  if (status === 'authenticated') return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
