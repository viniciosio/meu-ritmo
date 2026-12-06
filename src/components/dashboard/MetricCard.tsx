import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui'

interface MetricCardProps {
  label: string
  value: ReactNode
  suffix?: ReactNode
  hint?: ReactNode
  /** Kept for API compatibility; stat cards show numbers, not icons. */
  icon?: ReactNode
  tone?: string
  footer?: ReactNode
  to?: string
  className?: string
}

/** A label, a figure and what it compares to. */
export function MetricCard({ label, value, suffix, hint, footer, to, className }: MetricCardProps) {
  const body = (
    <>
      <p className="text-[13px] text-fg-2">{label}</p>
      <p className="tabular mt-3 flex items-baseline gap-1.5 text-[30px] font-medium leading-none tracking-[-0.02em] text-fg">
        {value}
        {suffix && <span className="text-sm font-normal tracking-normal text-fg-muted">{suffix}</span>}
      </p>
      {hint && <p className="mt-2 text-xs text-fg-muted">{hint}</p>}
      {footer && <div className="mt-4">{footer}</div>}
    </>
  )
  const cls = cn('block p-5', className)
  return (
    <Card interactive={!!to}>
      {to ? (
        <Link to={to} className={cn(cls, 'rounded-card')}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </Card>
  )
}
