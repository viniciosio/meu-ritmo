import type { ReactNode } from 'react'
import type { CoverImage } from '@/services/workoutCovers'
import { Heartbeat } from './Heartbeat'

interface Props {
  eyebrow: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  photo?: CoverImage
}

/** Dashboard header over a real training photo, with the live heart-rate line. */
export function DashboardHeader({ eyebrow, title, description, actions, photo }: Props) {
  return (
    <section aria-labelledby="dash-title" className="relative isolate overflow-hidden rounded-card border border-line bg-surface">
      {photo && (
        <img
          src={photo.url}
          alt=""
          decoding="async"
          className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[center_35%] lg:w-[64%]"
        />
      )}
      {/* Neutral scrim so the text always sits on calm, readable space */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--fytro-surface)_80%,transparent),color-mix(in_srgb,var(--fytro-surface)_55%,transparent))] lg:bg-[linear-gradient(90deg,var(--fytro-surface)_36%,color-mix(in_srgb,var(--fytro-surface)_55%,transparent)_58%,transparent_85%)]" />
      <Heartbeat className="pointer-events-none absolute bottom-4 right-4 -z-10 h-10 w-[46%] lg:left-[30%] lg:right-auto lg:w-[30%]" />
      <div className="flex min-h-[184px] flex-col justify-center gap-4 p-6 sm:p-8 lg:min-h-[232px] lg:max-w-[52%]">
        <div>
          <p className="text-[13px] text-fg-2">{eyebrow}</p>
          <h1 id="dash-title" className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.01em] text-fg sm:text-[34px]">
            {title}
          </h1>
          {description && <p className="mt-1.5 text-sm text-fg-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  )
}
