import { useRef, useState, type FocusEvent, type MouseEvent } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { ChevronLeft, Play } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useData } from '@/store/StoreProvider'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { NAV_ITEMS } from './nav'
import { Logo } from './Logo'
import { Avatar } from './Avatar'

const COLLAPSED_KEY = 'meuritmo:sidebar-collapsed'
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Glass sidebar. md: icon rail · lg+: full menu that can be collapsed to the rail (remembered in this browser).
 * A pill slides to the hovered item, its icon bounces, and the rail shows the item's name beside it.
 * Hidden below md (bottom nav instead).
 */
export function Sidebar() {
  const { user, sessions } = useData()
  const running = sessions.find((s) => s.status === 'in_progress')
  const large = useMediaQuery('(min-width: 1024px)')
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const wide = large && !collapsed
  const listRef = useRef<HTMLUListElement>(null)
  const [pill, setPill] = useState<{ y: number; h: number; on: boolean }>({ y: 0, h: 44, on: false })
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)

  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    setTip(null)
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0')
    } catch {
      /* the choice just isn't remembered */
    }
  }

  const enter = (e: MouseEvent<HTMLAnchorElement> | FocusEvent<HTMLAnchorElement>, label: string) => {
    const a = e.currentTarget
    setPill({ y: a.offsetTop, h: a.offsetHeight, on: true })
    const icon = a.querySelector('[data-icon]')
    if (icon) {
      icon.classList.remove('nav-pop')
      void (icon as HTMLElement).offsetWidth
      icon.classList.add('nav-pop')
    }
    if (!wide) {
      const r = a.getBoundingClientRect()
      setTip({ text: label, x: r.right + 14, y: r.top + r.height / 2 })
    }
  }
  const leave = () => {
    setPill((p) => ({ ...p, on: false }))
    setTip(null)
  }

  return (
    <aside
      aria-label="Navegação principal"
      className={cn(
        'sticky top-0 z-30 hidden h-dvh shrink-0 p-3 transition-[width] duration-500 ease-[var(--ease-smooth)] md:block',
        wide ? 'w-[272px]' : 'w-[100px]',
      )}
    >
      <div className={cn('glass relative flex h-full flex-col', wide ? 'rounded-[30px]' : 'rounded-[38px]')}>
        {large && (
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            className="absolute -right-4 top-9 z-10 grid size-8 place-items-center rounded-full bg-fg text-bg shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-transform duration-[450ms] ease-[var(--ease-spring)] hover:scale-110"
          >
            <ChevronLeft className={cn('size-4 transition-transform duration-500 ease-[var(--ease-smooth)]', collapsed && 'rotate-180')} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}

        <div className={cn('flex h-[76px] shrink-0 items-center', wide ? 'px-5' : 'justify-center')}>
          <Link to="/" aria-label="Meu Ritmo — início" className="rounded-full">
            {wide ? <Logo className="nav-fade" /> : <Logo collapsed />}
          </Link>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 [scrollbar-width:none]">
          <ul ref={listRef} className="relative space-y-1" onMouseLeave={leave}>
            <li
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 rounded-full bg-[var(--glass-hover)] transition-[transform,opacity] duration-500 ease-[var(--ease-spring)]"
              style={{ transform: `translateY(${pill.y}px)`, height: pill.h, opacity: pill.on ? 1 : 0 }}
            />
            {NAV_ITEMS.map(({ to, label, short, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  title={wide ? undefined : label}
                  onMouseEnter={(e) => enter(e, label)}
                  onFocus={(e) => enter(e, label)}
                  onBlur={leave}
                  className={({ isActive }) =>
                    cn(
                      'group relative z-[1] flex h-11 items-center gap-3.5 whitespace-nowrap rounded-full text-[15px] font-medium transition-colors duration-200',
                      wide ? 'px-4' : 'justify-center',
                      isActive ? 'glass-item-on text-fg' : 'text-fg-2 hover:text-fg',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span data-icon className="grid shrink-0 place-items-center">
                        <Icon className={cn('size-5', isActive ? 'text-primary' : 'text-fg-muted group-hover:text-fg')} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      {wide ? (
                        <span className="nav-fade truncate transition-transform duration-[450ms] ease-[var(--ease-spring)] group-hover:translate-x-1">{label}</span>
                      ) : (
                        <span className="sr-only">{short}</span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {running && (
          <div className="shrink-0 px-3 pb-3">
            <Link
              to={`/treinos/sessao/${running.id}`}
              className={cn('flex items-center gap-3 rounded-[22px] p-2 transition-colors hover:bg-[var(--glass-hover)]', !wide && 'justify-center')}
              title="Continuar sessão em andamento"
            >
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
                <Play className="size-4" aria-hidden="true" />
                <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-success ring-2 ring-bg" />
              </span>
              {wide ? (
                <span className="nav-fade min-w-0">
                  <span className="block text-xs text-fg-2">Sessão em andamento</span>
                  <span className="block truncate text-sm font-medium text-fg">{running.workoutName}</span>
                </span>
              ) : (
                <span className="sr-only">Continuar sessão em andamento</span>
              )}
            </Link>
          </div>
        )}

        <div className="shrink-0 border-t border-[var(--glass-edge)] p-3">
          <Link
            to="/perfil"
            className={cn('flex items-center gap-3 rounded-full p-1.5 transition-colors hover:bg-[var(--glass-hover)]', !wide && 'justify-center')}
            title="Perfil"
          >
            <Avatar name={user.name} src={user.avatarUrl} size="sm" />
            {wide ? (
              <span className="nav-fade min-w-0">
                <span className="block truncate text-sm font-medium text-fg">{user.name || 'Seu perfil'}</span>
                <span className="block truncate text-xs text-fg-muted">Dados salvos neste navegador</span>
              </span>
            ) : (
              <span className="sr-only">Perfil</span>
            )}
          </Link>
        </div>
      </div>

      {tip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[60] whitespace-nowrap rounded-xl bg-fg/90 px-3.5 py-2 text-sm font-medium text-bg shadow-[0_10px_30px_rgba(0,0,0,0.3)] backdrop-blur-md"
          style={{ transform: `translate(${tip.x}px, calc(${tip.y}px - 50%))` }}
        >
          {tip.text}
        </div>
      )}
    </aside>
  )
}
