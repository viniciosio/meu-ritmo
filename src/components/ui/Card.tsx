import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Card({ className, interactive, ...rest }: ComponentProps<'div'> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-card shadow-card',
        interactive && 'transition-colors duration-[180ms] hover:bg-card-hover',
        className,
      )}
      {...rest}
    />
  )
}

interface CardHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
  as?: 'h2' | 'h3'
}

export function CardHeader({ title, subtitle, icon, action, className, as: H = 'h2' }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-bg-2 text-fg-2 [&_svg]:size-[18px] [&_svg]:stroke-[1.5]" aria-hidden="true">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <H className="truncate text-base font-semibold text-fg">{title}</H>
          {subtitle && <p className="truncate text-[13px] text-fg-muted">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-1">{action}</div>}
    </div>
  )
}
