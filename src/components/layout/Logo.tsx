import { cn } from '@/lib/cn'
import { BrandIcon, BrandWordmark } from '@/components/brand/Brand'

/** Square app icon (the "M runner" on a neon tile). */
export function LogoMark({ className, animated = true }: { className?: string; animated?: boolean }) {
  return <BrandIcon animated={animated} className={cn('size-9', className)} />
}

/** Horizontal lockup used in the sidebar: icon + "Meu Ritmo" wordmark with tagline. */
export function Logo({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-3', className)}>
      <BrandIcon className="size-10" />
      {!collapsed && <BrandWordmark tagline className="w-[148px] text-fg" />}
    </span>
  )
}
