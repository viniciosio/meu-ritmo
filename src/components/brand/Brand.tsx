/**
 * "Meu Ritmo" brand marks, redrawn as vectors from the official logo:
 * a lime "M" whose right side becomes a running figure (two swooshes + head),
 * on a flat dark tile, plus the "Meu Ritmo" wordmark.
 */
import { cn } from '@/lib/cn'
import { TAGLINE, WORDMARK } from './brandPaths'

export const BRAND_NAME = 'Meu Ritmo'
export const BRAND_TAGLINE = 'Sua rotina fitness organizada'

// Symbol geometry in a 100 × 100 space.
const M_STROKE = 'M13 71 L31 38 Q34 33 38 38 L50 60 L59 45'
const SWOOSH_INNER = 'M56 39 C71 41 80 53 76 66 C73 74 65 80 55 84 C63 75 67 67 66 59 C65 52 62 46 56 39 Z'
const SWOOSH_OUTER = 'M66 28 C80 31 89 42 88 54 C87 64 81 72 73 78 C78 70 80 62 79 54 C78 43 73 34 66 28 Z'

/** The "M runner" glyph alone (transparent background). */
export function BrandSymbol({ className }: { className?: string }) {
  return (
    <svg viewBox="6 14 88 76" className={className} aria-hidden="true">
      <path d={M_STROKE} fill="none" stroke="#C5F03C" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />
      <path d={SWOOSH_INNER} fill="#C5F03C" />
      <path d={SWOOSH_OUTER} fill="#C5F03C" />
      <circle cx="81" cy="24" r="6.5" fill="#C5F03C" />
    </svg>
  )
}

/** App icon: the lime mark on a flat dark tile with a hairline edge. */
export function BrandIcon({ className }: { className?: string; animated?: boolean }) {
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-[28%] bg-[#151612] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]', className)}
      aria-hidden="true"
    >
      <BrandSymbol className="h-[64%] w-[70%]" />
    </span>
  )
}

/** "Meu Ritmo" wordmark ("Meu" in the text color, "Ritmo" in lime), optional tagline. */
export function BrandWordmark({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  const gap = 20
  const k = WORDMARK.width / TAGLINE.width
  const tagH = TAGLINE.height * k
  const h = WORDMARK.height + (tagline ? gap + tagH : 0)
  return (
    <svg viewBox={`-4 -6 ${WORDMARK.width + 10} ${h + 12}`} className={className} role="img" aria-label={`${BRAND_NAME} — ${BRAND_TAGLINE}`}>
      <path d={WORDMARK.meu} fill="currentColor" />
      <path d={WORDMARK.ritmo} fill="#C5F03C" />
      {tagline && <path d={TAGLINE.d} transform={`translate(2 ${WORDMARK.height + gap}) scale(${k})`} fill="currentColor" opacity="0.72" />}
    </svg>
  )
}

/** Horizontal lockup: icon + wordmark (+ tagline). */
export function BrandLockup({ className, iconClassName, wordClassName, tagline = true }: { className?: string; iconClassName?: string; wordClassName?: string; tagline?: boolean }) {
  return (
    <span className={cn('flex items-center gap-4', className)}>
      <BrandIcon className={cn('size-16', iconClassName)} />
      <BrandWordmark tagline={tagline} className={cn('w-[240px] text-fg', wordClassName)} />
    </span>
  )
}
