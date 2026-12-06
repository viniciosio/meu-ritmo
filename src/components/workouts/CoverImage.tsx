import { cn } from '@/lib/cn'
import type { CoverImage as Cover } from '@/services/workoutCovers'

/** A workout photo. Decorative (alt=""), lazy-loaded, with a neutral placeholder while it loads. */
export function CoverImage({ cover, className, eager }: { cover?: Cover; className?: string; eager?: boolean }) {
  return (
    <div className={cn('relative overflow-hidden bg-bg-2', className)}>
      {cover && (
        <img
          src={cover.url}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  )
}
