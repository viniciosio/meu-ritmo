import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
  compact?: boolean
}

export function EmptyState({ icon, title, description, action, className, compact }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'gap-2 px-4 py-8' : 'gap-3 px-6 py-14', className)}>
      <span
        className={cn(
          'grid place-items-center rounded-2xl border border-line bg-bg-2 text-fg-muted',
          compact ? 'size-11 [&_svg]:size-5' : 'size-14 [&_svg]:size-6',
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="max-w-sm space-y-1">
        <p className={cn('font-semibold text-fg', compact ? 'text-sm' : 'text-base')}>{title}</p>
        {description && <p className="text-[13px] leading-relaxed text-fg-muted">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
