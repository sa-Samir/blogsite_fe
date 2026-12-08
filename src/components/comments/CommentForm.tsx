import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { errorMessage, isApiError } from '../../api/errors'
import { COMMENT_MAX_LENGTH } from '../../hooks/comments'
import { Button } from '../ui'

type Props = {
  label: string
  submitLabel: string
  initialValue?: string
  placeholder?: string
  autoFocus?: boolean
  /** Clear the box after a successful submit (new comments, not edits). */
  resetOnSuccess?: boolean
  onSubmit: (content: string) => Promise<unknown>
  onCancel?: () => void
}

/** Text box for new comments, replies and edits. Ctrl/⌘+Enter submits. */
export function CommentForm({
  label,
  submitLabel,
  initialValue = '',
  placeholder,
  autoFocus,
  resetOnSuccess,
  onSubmit,
  onCancel,
}: Props) {
  const id = useId()
  const [value, setValue] = useState(initialValue)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [waitSeconds, setWaitSeconds] = useState(0)

  // After a 429, count down Retry-After before allowing another try.
  useEffect(() => {
    if (waitSeconds <= 0) return
    const timer = setTimeout(() => setWaitSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [waitSeconds])

  const tooLong = value.length > COMMENT_MAX_LENGTH
  const blank = value.trim() === ''
  const unchanged = value === initialValue && initialValue !== ''

  const submit = async (event?: FormEvent) => {
    event?.preventDefault()
    if (blank) return setError('Write something first.')
    if (tooLong) return setError(`Comments can be at most ${COMMENT_MAX_LENGTH} characters.`)
    if (submitting || waitSeconds > 0) return
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(value)
      if (resetOnSuccess) setValue('')
    } catch (err) {
      const fieldError = isApiError(err) ? err.details.find((d) => d.field === 'content') : undefined
      setError(fieldError?.message ?? errorMessage(err))
      if (isApiError(err) && err.status === 429) setWaitSeconds(err.retryAfter ?? 60)
    } finally {
      setSubmitting(false)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit()
    if (event.key === 'Escape' && onCancel) onCancel()
  }

  const showCounter = value.length > COMMENT_MAX_LENGTH * 0.8

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          if (error && waitSeconds === 0) setError(null)
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`block w-full rounded-md border bg-white px-3 py-2 text-sm leading-relaxed shadow-xs outline-none [field-sizing:content] min-h-20 focus:ring-2 ${
          error ? 'border-red-500 focus:ring-red-200' : 'border-stone-300 focus:border-stone-500 focus:ring-stone-200'
        }`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="py-1.5" loading={submitting} disabled={waitSeconds > 0 || unchanged}>
          {waitSeconds > 0 ? `Wait ${waitSeconds}s` : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" className="py-1.5" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        {showCounter && (
          <span className={`ml-auto text-xs ${tooLong ? 'text-red-600' : 'text-stone-500'}`}>
            {value.length}/{COMMENT_MAX_LENGTH}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  )
}
