import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Dumbbell, Flame, Play, Search } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { Button, Modal } from '@/components/ui'
import { cn } from '@/lib/cn'
import { NAV_ITEMS } from './nav'
import { LogoMark } from './Logo'
import { BrandWordmark } from '@/components/brand/Brand'
import { Avatar } from './Avatar'
import { GlobalSearch } from './GlobalSearch'
import { NotificationsMenu } from './NotificationsMenu'
import { formatShortDate, formatWeekdayShort } from '@/lib/date'
import { useNow } from '@/hooks/useNow'
import { useTrainNow } from '@/hooks/useTrainNow'
import { activeStreak } from '@/services/metrics'

function useSection() {
  const { pathname } = useLocation()
  return [...NAV_ITEMS].reverse().find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to))) ?? NAV_ITEMS[0]
}

export function Topbar() {
  const data = useData()
  const { user } = data
  const section = useSection()
  const now = useNow()
  const train = useTrainNow()
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const streak = useMemo(() => activeStreak(data.sessions, data.schedule, now), [data.sessions, data.schedule, now])
  const inSession = pathname.startsWith('/treinos/sessao/')

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--glass-edge)] bg-bg/70 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        {/* Mobile: brand wordmark + current section */}
        <Link to="/" className="flex min-w-0 flex-1 items-center gap-2.5 md:hidden" aria-label="Meu Ritmo — início">
          <LogoMark className="size-9" />
          <span className="min-w-0 leading-none">
            <BrandWordmark className="block h-[17px] w-auto text-fg" />
            <span className="mt-1.5 block truncate text-xs font-medium text-fg-muted">{section.label}</span>
          </span>
        </Link>

        {/* Desktop: section badge + search */}
        <div className="hidden min-w-0 flex-1 items-center gap-5 md:flex">
          <div className="hidden min-w-0 xl:block">
            <p className="whitespace-nowrap text-xs text-fg-muted">{formatWeekdayShort(now)}, {formatShortDate(now)}</p>
            <p className="truncate text-[15px] font-medium text-fg">{section.label}</p>
          </div>
          <GlobalSearch className="max-w-md" />
        </div>

        <div className="flex items-center gap-2">
          {streak > 0 && (
            <span
              className="hidden h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-[13px] text-fg lg:inline-flex"
              title="Dias seguidos com treino ou descanso planejado"
            >
              <Flame className="size-4 text-accent" aria-hidden="true" />
              <span className="tabular font-medium">{streak}</span>
              <span className="font-normal text-fg-2">{streak === 1 ? 'dia' : 'dias'}</span>
            </span>
          )}
          {!inSession && (
            <span className="hidden md:inline-flex">
            <Button
              size="sm"
              onClick={() => void train.go()}
              className={cn('h-10 px-3 sm:px-4', train.mode === 'continue' && 'bg-success text-on-primary hover:bg-success/90')}
              leftIcon={train.mode === 'continue' ? <Play className="size-4" /> : <Dumbbell className="size-4" />}
              aria-label={train.label}
            >
              {train.label}
            </Button>
            </span>
          )}
          <Button variant="ghost" iconOnly aria-label="Buscar" className="size-10 border border-line bg-bg-2 md:hidden" onClick={() => setSearchOpen(true)}>
            <Search className="size-[18px]" />
          </Button>
          <NotificationsMenu />
          <Link to="/perfil" aria-label="Abrir perfil" className="ml-0.5 hidden rounded-full sm:block">
            <Avatar name={user.name} src={user.avatarUrl} size="sm" className="size-10" />
          </Link>
        </div>
      </div>
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Buscar">
        <div className="min-h-[280px]">
          <GlobalSearch autoFocus onNavigate={() => setSearchOpen(false)} />
        </div>
      </Modal>
    </header>
  )
}
