import type { ReactNode } from 'react'
import { errorMessage } from '../api/errors'
import { useAuth } from '../auth/context'
import { Button, PageLoader } from './ui'

/**
 * While a stored session is being restored, show a loader instead of the app
 * (so protected pages don't flash a redirect). If the backend can't be
 * reached, say so and offer a retry.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const { status, error, retry, logout } = useAuth()

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">Can't restore your session</h1>
        <p className="mt-2 text-stone-600">{errorMessage(error)}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={retry}>Try again</Button>
          <Button variant="secondary" onClick={() => void logout()}>
            Continue logged out
          </Button>
        </div>
      </div>
    )
  }
  return children
}
