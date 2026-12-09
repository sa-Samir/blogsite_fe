import type { ComponentProps, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { forwardRef, useId } from 'react'
import { errorMessage, isApiError } from '../api/errors'
import { buttonClass, type Variant } from './buttonClass'

export function Button({
  variant = 'primary',
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}: ComponentProps<'button'> & { variant?: Variant; loading?: boolean }) {
  return (
    <button className={buttonClass(variant, className)} disabled={disabled || loading} {...props}>
      {loading && <Spinner small />}
      {children}
    </button>
  )
}

export function Spinner({ small = false, label = 'Loading' }: { small?: boolean; label?: string }) {
  return (
    <span role="status" aria-label={label} className="inline-flex">
      <span
        className={`${small ? 'size-4' : 'size-6'} animate-spin rounded-full border-2 border-current border-t-transparent opacity-70`}
      />
    </span>
  )
}

export function PageLoader() {
  return (
    <div className="flex justify-center py-24 text-fg-muted">
      <Spinner />
    </div>
  )
}

type FieldProps = { label: string; error?: string; hint?: ReactNode }

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  function TextField({ label, error, hint, id, className = '', ...props }, ref) {
    const autoId = useId()
    const inputId = id ?? autoId
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
    return (
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-sm font-medium text-fg">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
            error ? 'border-danger focus:ring-danger/25' : 'border-line-strong focus:border-accent focus:ring-accent/25'
          } ${className}`}
          {...props}
        />
        <FieldMessage id={inputId} error={error} hint={hint} />
      </div>
    )
  },
)

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  function TextArea({ label, error, hint, id, className = '', ...props }, ref) {
    const autoId = useId()
    const inputId = id ?? autoId
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
    return (
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-sm font-medium text-fg">
          {label}
        </label>
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-base leading-relaxed outline-none [field-sizing:content] focus:ring-2 ${
            error ? 'border-danger focus:ring-danger/25' : 'border-line-strong focus:border-accent focus:ring-accent/25'
          } ${className}`}
          {...props}
        />
        <FieldMessage id={inputId} error={error} hint={hint} />
      </div>
    )
  },
)

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: ReactNode }) {
  if (error)
    return (
      <p id={`${id}-error`} className="text-sm text-danger">
        {error}
      </p>
    )
  if (hint)
    return (
      <p id={`${id}-hint`} className="text-sm text-fg-muted">
        {hint}
      </p>
    )
  return null
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'info' | 'success'; children: ReactNode }) {
  const styles = {
    error: 'border-danger/30 bg-danger/10 text-danger',
    info: 'border-line-strong bg-surface text-fg',
    success: 'border-success/30 bg-success/10 text-success',
  }[kind]
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  )
}

/** For failed queries: a message plus "Try again" (network/5xx only). */
export function QueryError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const retryable = !isApiError(error) || error.status === 0 || error.status >= 500
  return (
    <div className="py-12 text-center">
      <p className="text-fg-muted">{errorMessage(error)}</p>
      {retryable && onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'amber' | 'green' }) {
  const styles = {
    neutral: 'bg-raised text-fg-muted',
    amber: 'bg-accent/15 text-accent',
    green: 'bg-success/15 text-success',
  }[tone]
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${styles}`}>{children}</span>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-6 py-16 text-center">
      <p className="font-medium text-fg">{title}</p>
      {children && <div className="mt-2 text-sm text-fg-muted">{children}</div>}
    </div>
  )
}
