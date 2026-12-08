import { errorMessage } from '../../api/errors'

/** A compact load error with a retry link, for use inside comment threads. */
export function QueryErrorInline({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <p className="py-3 text-sm text-stone-600">
      {errorMessage(error)}{' '}
      <button className="font-medium underline" onClick={onRetry}>
        Try again
      </button>
    </p>
  )
}
