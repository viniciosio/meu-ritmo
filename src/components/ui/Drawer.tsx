import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useFocusTrap, useScrollLock } from '@/hooks/useFocusTrap'
import { Button } from './Button'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  side?: 'right' | 'left'
  className?: string
}

export function Drawer({ open, onClose, title, children, footer, side = 'right', className }: DrawerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useFocusTrap(ref, open, onClose)
  useScrollLock(open)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade-in bg-black/70" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'absolute inset-y-0 flex w-[88vw] max-w-sm flex-col border-line bg-surface shadow-pop outline-none',
          side === 'right' ? 'right-0 animate-slide-in-right border-l' : 'left-0 animate-slide-in-left border-r',
          className,
        )}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-line px-5">
          <h2 id={titleId} className="text-base font-semibold text-fg">
            {title}
          </h2>
          <Button variant="ghost" size="sm" iconOnly aria-label="Fechar" onClick={onClose}>
            <X className="size-[18px]" />
          </Button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto p-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line p-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
