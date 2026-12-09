/**
 * Generated artwork standing in for the template's photos (the API has no
 * images). The same post id always gives the same picture.
 */
export function Cover({ seed, className = '' }: { seed: string; className?: string }) {
  const h = hash(seed)
  const pick = (n: number, min: number, max: number) => min + ((h >>> n) % (max - min + 1))
  const cx = pick(0, 15, 85)
  const cy = pick(7, 20, 80)
  const r = pick(13, 28, 46)
  const angle = pick(19, 0, 179)
  const rings = pick(23, 3, 6)
  const id = `cover-${h.toString(36)}`

  return (
    <div aria-hidden className={`relative overflow-hidden rounded-2xl border border-line bg-sunken ${className}`}>
      <svg viewBox="0 0 100 50" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id={`${id}-glow`} cx={`${cx}%`} cy={`${cy}%`} r={`${r}%`}>
            <stop offset="0%" stopColor="#ffd119" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#ffd119" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffd119" stopOpacity="0" />
          </radialGradient>
          <pattern id={`${id}-grid`} width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M5 0H0V5" fill="none" stroke="#ffffff" strokeOpacity="0.05" strokeWidth="0.15" />
          </pattern>
        </defs>
        <rect width="100" height="50" fill={`url(#${id}-grid)`} />
        <rect width="100" height="50" fill={`url(#${id}-glow)`} />
        <g transform={`rotate(${angle} ${cx} ${cy / 2})`} fill="none" stroke="#ffd119">
          {Array.from({ length: rings }, (_, i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy / 2}
              rx={6 + i * 6}
              ry={2 + i * 2.2}
              strokeOpacity={0.5 - i * 0.07}
              strokeWidth="0.2"
            />
          ))}
        </g>
      </svg>
    </div>
  )
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
