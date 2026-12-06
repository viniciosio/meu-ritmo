import type { ComponentProps, ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'size'> & {
  label?: ReactNode
  description?: ReactNode
  size?: 'md' | 'lg'
  tone?: 'primary' | 'success'
}

/** Native checkbox (keyboard + screen reader) with a custom visual box. */
export function Checkbox({ label, description, className, size = 'md', tone = 'primary', disabled, ...rest }: CheckboxProps) {
  const box = size === 'lg' ? 'size-6 rounded-lg' : 'size-5 rounded-md'
  const checkedTone =
    tone === 'success'
      ? 'peer-checked:bg-success peer-checked:border-success'
      : 'peer-checked:bg-primary peer-checked:border-primary'
  const control = (
    <span className="relative inline-flex shrink-0">
      <input type="checkbox" className="peer absolute inset-0 z-10 m-0 cursor-pointer opacity-0 disabled:cursor-not-allowed" disabled={disabled} {...rest} />
      <span
        aria-hidden="true"
        className={cn(
          box,
          checkedTone,
          'grid place-items-center border-2 border-fg-muted/70 bg-transparent text-on-primary transition-colors duration-[180ms] peer-hover:border-fg-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:opacity-50 [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100',
        )}
      >
        <Check className={size === 'lg' ? 'size-4' : 'size-3.5'} strokeWidth={3} />
      </span>
    </span>
  )
  if (!label) return <span className={className}>{control}</span>
  return (
    <label className={cn('flex cursor-pointer items-start gap-3', disabled && 'cursor-not-allowed opacity-60', className)}>
      <span className="pt-0.5">{control}</span>
      <span className="min-w-0">
        <span className="block text-sm text-fg">{label}</span>
        {description && <span className="block text-xs text-fg-muted">{description}</span>}
      </span>
    </label>
  )
}
