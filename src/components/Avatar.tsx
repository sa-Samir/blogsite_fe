/** Initials in a circle: the API has no profile pictures. */
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'size-8 text-xs', md: 'size-11 text-sm', lg: 'size-20 text-2xl' }
  const initials = name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?'
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full border border-line-strong bg-raised font-display font-semibold text-accent ${sizes[size]}`}
    >
      {initials}
    </span>
  )
}
