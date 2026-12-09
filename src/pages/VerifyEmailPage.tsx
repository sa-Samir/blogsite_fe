import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import { useAuth } from '../auth/context'
import { buttonClass } from '../components/buttonClass'
import { Alert, PageLoader } from '../components/ui'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function VerifyEmailPage() {
  useDocumentTitle('Confirm email')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { status } = useAuth()
  const queryClient = useQueryClient()

  // A query (not an effect) so React StrictMode's double render sends one request.
  const verify = useQuery({
    queryKey: queryKeys.verifyEmail(token),
    queryFn: async () => {
      await authApi.verifyEmail(token)
      return true
    },
    enabled: token !== '',
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  useEffect(() => {
    if (verify.isSuccess) void queryClient.invalidateQueries({ queryKey: queryKeys.me })
  }, [verify.isSuccess, queryClient])

  return (
    <div className="mx-auto max-w-md text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Confirm your email</h1>
      <div className="mt-6 text-left">
        {!token ? (
          <Alert>This link is missing its token. Open the link from your email again.</Alert>
        ) : verify.isPending ? (
          <PageLoader />
        ) : verify.isError ? (
          <Alert>
            {errorMessage(verify.error)}
            {status === 'authenticated' && (
              <>
                {' '}
                You can request a new link in{' '}
                <Link to="/settings" className="font-medium underline">
                  settings
                </Link>
                .
              </>
            )}
          </Alert>
        ) : (
          <Alert kind="success">Your email address is confirmed. Thanks!</Alert>
        )}
      </div>
      {(!token || !verify.isPending) && (
        <Link to="/" className={buttonClass('secondary', 'mt-8')}>
          Go to the home page
        </Link>
      )}
    </div>
  )
}
