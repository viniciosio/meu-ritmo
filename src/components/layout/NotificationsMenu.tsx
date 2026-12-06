import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, BellOff, CalendarClock, Flag, PlayCircle, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useData } from '@/store/StoreProvider'
import { deriveNotifications, type AppNotification } from '@/services/notifications'
import { useNow } from '@/hooks/useNow'
import { Button } from '@/components/ui'
import { isNativeApp } from '@/lib/platform'

const kindIcon: Record<AppNotification['kind'], typeof Bell> = {
  session: PlayCircle,
  overdue: TriangleAlert,
  upcoming: CalendarClock,
  goal: Flag,
}
const toneCls: Record<AppNotification['tone'], string> = {
  primary: 'bg-primary/14 text-primary',
  danger: 'bg-danger/14 text-danger',
  warning: 'bg-warning/14 text-warning',
  accent: 'bg-accent/14 text-accent',
}

export function NotificationsMenu() {
  const data = useData()
  const now = useNow(60_000)
  const items = useMemo(() => deriveNotifications(data, now), [data, now])
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrap} className="relative">
      <Button
        ref={btn}
        variant="ghost"
        iconOnly
        aria-label={items.length ? `Notificações (${items.length})` : 'Notificações'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="relative border border-line bg-bg-2"
      >
        <Bell className="size-[18px]" />
        {items.length > 0 && (
          <span className="tabular absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-[18px] text-[#1b0d02]">
            {items.length}
          </span>
        )}
      </Button>
      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Notificações"
          className="fixed inset-x-4 top-[76px] z-40 animate-scale-in rounded-card border border-line-strong bg-surface shadow-pop sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[360px]"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-fg">Notificações</p>
            <Link to="/perfil#notificacoes" onClick={() => setOpen(false)} className="text-xs font-medium text-primary hover:underline">
              Preferências
            </Link>
          </div>
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
              <BellOff className="size-6 text-fg-muted" aria-hidden="true" />
              <p className="text-sm text-fg-2">Tudo em dia por aqui.</p>
            </div>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto p-1.5 scrollbar-thin">
              {items.map((n) => {
                const Icon = kindIcon[n.kind]
                return (
                  <li key={n.id}>
                    <Link
                      to={n.href}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-card-hover focus-visible:bg-card-hover"
                    >
                      <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', toneCls[n.tone])}>
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-fg">{n.title}</span>
                        <span className="block truncate text-xs text-fg-2">{n.description}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="border-t border-line px-4 py-2.5 text-[11px] text-fg-muted">
            {isNativeApp() ? 'Os lembretes chegam como notificação do celular, mesmo com o app fechado.' : 'No navegador, os lembretes funcionam apenas com o Meu Ritmo aberto.'}
          </p>
        </div>
      )}
    </div>
  )
}
