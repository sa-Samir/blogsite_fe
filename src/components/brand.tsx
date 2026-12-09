import { Link } from 'react-router'
import { config } from '../config'

/** Yellow mark with the site's initial, plus the site name. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`} aria-label={`${config.appName} home`}>
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-lg bg-accent font-display text-base font-bold text-accent-fg"
      >
        {config.appName.trim().charAt(0).toUpperCase() || 'B'}
      </span>
      <span className="font-display text-lg font-semibold tracking-tight text-fg">{config.appName}</span>
    </Link>
  )
}

/** Small rounded label above headings, as in the template. */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium tracking-wide text-fg-muted uppercase">
      {children}
    </span>
  )
}

/** Eyebrow + large heading, with an optional action on the right. */
export function SectionHeading({
  eyebrow,
  title,
  action,
  as: Tag = 'h2',
}: {
  eyebrow?: string
  title: React.ReactNode
  action?: React.ReactNode
  as?: 'h1' | 'h2'
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-3">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Tag className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{title}</Tag>
      </div>
      {action}
    </div>
  )
}

/** The template's "↗" arrow in a yellow circle. */
export function ArrowIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden className={`size-4 ${className}`}>
      <path d="M5 11 11 5M6 5h5v5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
