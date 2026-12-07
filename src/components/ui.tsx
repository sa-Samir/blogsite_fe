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
    <div className="flex justify-center py-24 text-stone-500">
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
        <label htmlFor={inputId} className="block text-sm font-medium text-stone-800">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-xs outline-none focus:ring-2 ${
            error ? 'border-red-500 focus:ring-red-200' : 'border-stone-300 focus:border-stone-500 focus:ring-stone-200'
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
        <label htmlFor={inputId} className="block text-sm font-medium text-stone-800">
          {label}
        </label>
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-md border bg-white px-3 py-2 text-base leading-relaxed shadow-xs outline-none [field-sizing:content] focus:ring-2 ${
            error ? 'border-red-500 focus:ring-red-200' : 'border-stone-300 focus:border-stone-500 focus:ring-stone-200'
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
      <p id={`${id}-error`} className="text-sm text-red-600">
        {error}
      </p>
    )
  if (hint)
    return (
      <p id={`${id}-hint`} className="text-sm text-stone-500">
        {hint}
      </p>
    )
  return null
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'info' | 'success'; children: ReactNode }) {
  const styles = {
    error: 'border-red-200 bg-red-50 text-red-800',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  }[kind]
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  )
}

/** For failed queries: a message plus "Try again" (network/5xx only). */
export function QueryError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const retryable = !isApiError(error) || error.status === 0 || error.status >= 500
  return (
    <div className="py-12 text-center">
      <p className="text-stone-700">{errorMessage(error)}</p>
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
    neutral: 'bg-stone-100 text-stone-700',
    amber: 'bg-amber-100 text-amber-900',
    green: 'bg-emerald-100 text-emerald-900',
  }[tone]
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${styles}`}>{children}</span>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center">
      <p className="font-medium text-stone-800">{title}</p>
      {children && <div className="mt-2 text-sm text-stone-600">{children}</div>}
    </div>
  )
}
