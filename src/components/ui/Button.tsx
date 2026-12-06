import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'inverse' | 'ghostInverse'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,border-color,color,transform] duration-[180ms] ease-[var(--ease-fytro)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'bg-card-hover text-fg border border-line hover:border-line-strong hover:bg-[color-mix(in_srgb,var(--fytro-card-hover)_80%,white_6%)]',
  outline: 'border border-line-strong text-fg hover:bg-card-hover',
  ghost: 'text-fg-2 hover:text-fg hover:bg-card-hover',
  inverse: 'bg-[#12160A] text-[#F4F6EF] hover:bg-[#1F2414]',
  ghostInverse: 'text-on-primary hover:bg-black/8',
  danger: 'bg-danger/12 text-danger border border-danger/25 hover:bg-danger hover:text-white',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-[13px] rounded-md',
  md: 'h-11 px-4 text-sm rounded-lg',
  lg: 'h-12 px-5 text-[15px] rounded-lg',
}

const iconSizes: Record<ButtonSize, string> = {
  sm: 'size-9 rounded-md',
  md: 'size-11 rounded-lg',
  lg: 'size-12 rounded-lg',
}

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', iconOnly = false, className?: string) {
  return cn(base, variants[variant], iconOnly ? iconSizes[size] : sizes[size], className)
}

interface CommonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  /** Square icon button. Requires aria-label. */
  iconOnly?: boolean
  fullWidth?: boolean
}

export type ButtonProps = ComponentProps<'button'> & CommonProps & { loading?: boolean }

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  iconOnly,
  fullWidth,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, iconOnly, cn(fullWidth && 'w-full', className))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : leftIcon}
      {iconOnly ? (loading ? null : children) : children}
      {!loading && rightIcon}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  iconOnly,
  fullWidth,
  className,
  children,
  ...rest
}: LinkProps & CommonProps) {
  return (
    <Link className={buttonClasses(variant, size, iconOnly, cn(fullWidth && 'w-full', className))} {...rest}>
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  )
}
