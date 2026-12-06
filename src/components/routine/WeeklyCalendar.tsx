import { useRef } from 'react'
import { Check, Moon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { formatLongDate, formatWeekdayShort, todayKey } from '@/lib/date'
import type { DaySummary } from '@/services/calendar'

interface Props {
  days: DaySummary[]
  selectedKey?: string
  onSelect?: (key: string) => void
  className?: string
}

/** 7-day strip. Markers: blue = workout planned, check = trained, moon = rest, dots = tasks. */
export function WeeklyCalendar({ days, selectedKey, onSelect, className }: Props) {
  const today = todayKey()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  return (
    <div role="group" aria-label="Semana" className={cn('grid grid-cols-7 gap-1.5 sm:gap-2', className)}>
      {days.map((d, i) => {
        const selected = d.key === selectedKey
        const isToday = d.key === today
        const trained = d.sessions.length > 0
        const label = [
          formatLongDate(d.date),
          isToday ? 'hoje' : '',
          trained ? 'treino realizado' : d.hasWorkout ? 'treino programado' : '',
          d.isRest ? 'descanso' : '',
          d.tasks.length ? `${d.tasksDone} de ${d.tasks.length} tarefas concluídas` : '',
        ]
          .filter(Boolean)
          .join(', ')
        return (
          <button
            key={d.key}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            aria-pressed={selected}
            aria-label={label}
            aria-current={isToday ? 'date' : undefined}
            disabled={!onSelect}
            onClick={() => onSelect?.(d.key)}
            onKeyDown={(e) => {
              const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1
              if (next >= 0 && next < days.length) {
                e.preventDefault()
                onSelect?.(days[next].key)
                refs.current[next]?.focus()
              }
            }}
            className={cn(
              'flex min-w-0 flex-col items-center gap-1.5 rounded-xl border py-2.5 transition-colors duration-[180ms] disabled:cursor-default sm:py-3',
              selected
                ? 'border-primary bg-primary text-on-primary'
                : isToday
                  ? 'border-primary/50 bg-primary/8 text-fg hover:bg-primary/14'
                  : 'border-line bg-bg-2 text-fg hover:bg-card-hover',
            )}
          >
            <span className={cn('text-xs', selected ? 'text-on-primary/70' : 'text-fg-muted')}>
              {formatWeekdayShort(d.date).slice(0, 3)}
            </span>
            <span className="tabular text-base font-semibold leading-none sm:text-lg">{d.date.getDate()}</span>
            <span className="flex h-4 items-center gap-1" aria-hidden="true">
              {trained ? (
                <span className={cn('grid size-4 place-items-center rounded-full', selected ? 'bg-on-primary text-primary' : 'bg-success text-on-primary')}>
                  <Check className="size-3" strokeWidth={3} />
                </span>
              ) : d.hasWorkout ? (
                <span className={cn('size-2 rounded-full', selected ? 'bg-on-primary' : 'bg-primary')} />
              ) : d.isRest ? (
                <Moon className={cn('size-3.5', selected ? 'text-on-primary/70' : 'text-fg-muted')} />
              ) : null}
              {d.tasks.length > 0 && <span className={cn('size-1.5 rounded-full', selected ? 'bg-on-primary/60' : 'bg-accent')} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
