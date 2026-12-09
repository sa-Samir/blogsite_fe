export type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

const variants: Record<Variant, string> = {
  // The template's yellow call-to-action.
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover disabled:bg-accent/40 disabled:text-accent-fg/70',
  secondary: 'border border-line-strong bg-surface text-fg hover:border-fg-subtle hover:bg-raised disabled:text-fg-subtle',
  danger: 'bg-danger-solid text-white hover:bg-danger-solid/85 disabled:bg-danger-solid/40',
  ghost: 'text-fg-muted hover:bg-raised hover:text-fg disabled:text-fg-subtle',
}

export const buttonClass = (variant: Variant = 'primary', extra = '') =>
  `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed ${variants[variant]} ${extra}`
