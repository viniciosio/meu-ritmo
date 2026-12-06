import { cn } from '@/lib/cn'

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function Avatar({ name, src, size = 'md', className }: { name: string; src?: string; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const sizes = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg', xl: 'size-24 text-3xl' }
  return src ? (
    <img src={src} alt="" className={cn('shrink-0 rounded-full object-cover ring-2 ring-line-strong', sizes[size], className)} />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-card-hover font-medium text-fg ring-2 ring-line-strong',
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
