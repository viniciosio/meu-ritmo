import { cn } from '@/lib/cn'

type Tone = 'primary' | 'success' | 'cyan' | 'accent' | 'warning'
const toneClass: Record<Tone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  cyan: 'bg-cyan',
  accent: 'bg-accent',
  warning: 'bg-warning',
}

interface ProgressBarProps {
  value: number
  max?: number
  label: string
  tone?: Tone
  size?: 'sm' | 'md'
  className?: string
  showValue?: boolean
}

/** Visual width is clamped to 0–100%; aria values keep the real numbers. */
export function ProgressBar({ value, max = 100, label, tone = 'primary', size = 'md', className, showValue }: ProgressBarProps) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(value, max)}
        aria-valuetext={`${Math.round((value / (max || 1)) * 100)}%`}
        className={cn('relative w-full overflow-hidden rounded-full bg-fg-muted/18', size === 'sm' ? 'h-1.5' : 'h-2')}
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-[250ms] ease-[var(--ease-fytro)]', toneClass[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showValue && <span className="tabular w-10 shrink-0 text-right text-xs font-medium text-fg-2">{Math.round(pct)}%</span>}
    </div>
  )
}
