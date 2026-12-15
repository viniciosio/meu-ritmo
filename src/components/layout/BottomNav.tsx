import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Dumbbell, MoreHorizontal, Play } from 'lucide-react'
import { useTrainNow } from '@/hooks/useTrainNow'
import { cn } from '@/lib/cn'
import { Drawer } from '@/components/ui'
import { BOTTOM_DRAWER, BOTTOM_LEFT, BOTTOM_RIGHT, type NavItem } from './nav'

/** Mobile navigation (< md). "Mais" opens a drawer with the remaining sections. */
export function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false)
  const { pathname } = useLocation()
  const train = useTrainNow()
  const moreActive = BOTTOM_DRAWER.some((i) => pathname.startsWith(i.to))
  const itemCls = (active: boolean) =>
    cn(
      'flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
      active ? 'text-primary' : 'text-fg-muted hover:text-fg-2',
    )
  const renderItem = ({ to, short, icon: Icon, end }: NavItem) => (
    <li key={to} className="flex flex-1">
      <NavLink to={to} end={end} className={({ isActive }) => itemCls(isActive)}>
        {({ isActive }) => (
          <>
            <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive && 'glass-item-on')}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            {short}
          </>
        )}
      </NavLink>
    </li>
  )
  return (
    <>
      <nav
        aria-label="Navegação principal"
        className="glass fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 rounded-[28px] md:hidden"
      >
        <ul className="flex h-16 items-stretch px-1">
          {BOTTOM_LEFT.map((item) => renderItem(item))}
          <li className="flex flex-1 justify-center">
            <button
              type="button"
              onClick={() => void train.go()}
              aria-label={train.label}
              className="-mt-6 flex flex-col items-center gap-1 text-[11px] font-medium text-fg"
            >
              <span
                className={cn(
                  'grid size-14 place-items-center rounded-full text-on-primary shadow-[0_8px_20px_rgba(0,0,0,0.35)] ring-4 ring-bg/70 transition-transform active:scale-95',
                  train.mode === 'continue' ? 'bg-success' : 'bg-primary',
                )}
              >
                {train.mode === 'continue' ? <Play className="size-6" aria-hidden="true" /> : <Dumbbell className="size-6" aria-hidden="true" />}
              </span>
              {train.mode === 'continue' ? 'Continuar' : 'Treinar'}
            </button>
          </li>
          {BOTTOM_RIGHT.map((item) => renderItem(item))}
          <li className="flex flex-1">
            <button
              type="button"
              className={itemCls(moreActive)}
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
            >
              <span className={cn('grid h-7 w-12 place-items-center rounded-full', moreActive && 'glass-item-on')}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </span>
              Mais
            </button>
          </li>
        </ul>
      </nav>
      <Drawer open={moreOpen} onClose={() => setMoreOpen(false)} title="Mais seções">
        <ul className="space-y-1">
          {BOTTOM_DRAWER.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex h-12 items-center gap-3 rounded-lg px-3 text-[15px] font-medium',
                    isActive ? 'bg-primary/14 text-fg' : 'text-fg-2 hover:bg-card',
                  )
                }
              >
                <Icon className="size-5 text-primary" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </Drawer>
    </>
  )
}
