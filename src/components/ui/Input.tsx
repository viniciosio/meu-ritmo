import type { ComponentProps, ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

export const controlClasses =
  'w-full min-w-0 rounded-lg border border-line-strong bg-bg-2 px-3.5 text-[15px] text-fg placeholder:text-fg-muted transition-[border-color,box-shadow,background-color] duration-[180ms] hover:border-[color-mix(in_srgb,var(--fytro-text-muted)_60%,transparent)] focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/25'

type InputProps = ComponentProps<'input'> & { leftIcon?: ReactNode; rightSlot?: ReactNode }

export function Input({ className, leftIcon, rightSlot, ...rest }: InputProps) {
  if (!leftIcon && !rightSlot) return <input className={cn(controlClasses, 'h-11', className)} {...rest} />
  return (
    <div className="relative">
      {leftIcon && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-fg-muted [&_svg]:size-4">
          {leftIcon}
        </span>
      )}
      <input className={cn(controlClasses, 'h-11', leftIcon && 'pl-10', rightSlot && 'pr-12', className)} {...rest} />
      {rightSlot && <span className="absolute inset-y-0 right-1.5 flex items-center">{rightSlot}</span>}
    </div>
  )
}

export function Textarea({ className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea className={cn(controlClasses, 'min-h-[88px] resize-y py-2.5 leading-relaxed', className)} {...rest} />
}

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

type SelectProps = Omit<ComponentProps<'select'>, 'children'> & { options: SelectOption[]; placeholder?: string }

/** Native select (best keyboard/mobile accessibility) with design-system styling. */
export function Select({ className, options, placeholder, ...rest }: SelectProps) {
  return (
    <div className="relative">
      <select className={cn(controlClasses, 'h-11 cursor-pointer appearance-none pr-10', className)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden="true" />
    </div>
  )
}
