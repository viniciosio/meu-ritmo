import { NavLink, Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useData } from '@/store/StoreProvider'
import { NAV_ITEMS } from './nav'
import { Logo } from './Logo'
import { Avatar } from './Avatar'

/** md: icon rail (76px) · lg+: full sidebar (248px). Hidden below md (bottom nav instead). */
export function Sidebar() {
  const { user, sessions } = useData()
  const running = sessions.find((s) => s.status === 'in_progress')
  return (
    <aside
      aria-label="Navegação principal"
      className="sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col border-r border-line bg-surface md:flex lg:w-[248px]"
    >
      <div className="flex h-[72px] items-center justify-center px-5 lg:justify-start">
        <Link to="/" aria-label="Meu Ritmo — início" className="rounded-lg">
          <span className="lg:hidden">
            <Logo collapsed />
          </span>
          <span className="hidden lg:block">
            <Logo />
          </span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
        <p className="mb-2 hidden px-3 text-xs text-fg-muted lg:block">Menu</p>
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ to, label, short, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                title={label}
                className={({ isActive }) =>
                  cn(
                    'group relative flex h-11 items-center justify-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors duration-[180ms] lg:h-9 lg:justify-start',
                    isActive ? 'bg-card-hover text-fg shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]' : 'text-fg-2 hover:bg-card hover:text-fg',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                                        <Icon className={cn('size-[18px] shrink-0', isActive ? 'text-primary' : 'text-fg-muted group-hover:text-fg-2')} strokeWidth={1.5} aria-hidden="true" />
                    <span className="hidden truncate lg:inline">{label}</span>
                    <span className="sr-only lg:hidden">{short}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {running && (
        <div className="px-3 pb-3">
          <Link
            to={`/treinos/sessao/${running.id}`}
            className="flex items-center justify-center gap-3 rounded-card border border-line bg-card p-3 transition-colors hover:bg-card-hover lg:justify-start"
            title="Continuar sessão em andamento"
          >
            <span className="relative grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-on-primary">
              <Play className="size-4" aria-hidden="true" />
              <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-success ring-2 ring-surface" />
            </span>
            <span className="hidden min-w-0 lg:block">
              <span className="block text-xs text-fg-2">Sessão em andamento</span>
              <span className="block truncate text-sm font-medium text-fg">{running.workoutName}</span>
            </span>
            <span className="sr-only lg:hidden">Continuar sessão em andamento</span>
          </Link>
        </div>
      )}
      <div className="border-t border-line p-3">
        <Link to="/perfil" className="flex items-center justify-center gap-3 rounded-lg p-2 hover:bg-card lg:justify-start" title="Perfil">
          <Avatar name={user.name} src={user.avatarUrl} size="sm" />
          <span className="hidden min-w-0 lg:block">
            <span className="block truncate text-sm font-medium text-fg">{user.name || 'Seu perfil'}</span>
            <span className="block truncate text-xs text-fg-muted">Dados salvos neste navegador</span>
          </span>
          <span className="sr-only lg:hidden">Perfil</span>
        </Link>
      </div>
    </aside>
  )
}
