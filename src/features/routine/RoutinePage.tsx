import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarRange, ChevronLeft, ChevronRight, Clock, Dumbbell, ListChecks, Moon, MoreVertical, Pencil, Play, Plus, Repeat, Bell, Sparkles, Trash2, CalendarClock, Check } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useNow } from '@/hooks/useNow'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, Button, Card, Dropdown, EmptyState, Select, useConfirm } from '@/components/ui'
import { ScheduleFormModal } from '@/components/routine/ScheduleFormModal'
import { RescheduleModal } from '@/components/routine/RescheduleModal'
import { useWorkoutHandlers } from '@/components/workouts/useWorkoutHandlers'
import { cn } from '@/lib/cn'
import { addDays, formatLongDate, formatShortDate, formatTime, formatWeekdayLong, formatWeekdayShort, startOfWeek, toDateKey, weekDays } from '@/lib/date'
import { summarizeDays, type DaySummary } from '@/services/calendar'

import type { ScheduleItem, ScheduleOccurrence } from '@/types'

const typeStyle = {
  workout: { bar: 'bg-primary', icon: Dumbbell, tone: 'primary' as const },
  other: { bar: 'bg-cyan', icon: Sparkles, tone: 'cyan' as const },
  task: { bar: 'bg-accent', icon: ListChecks, tone: 'accent' as const },
  rest: { bar: 'bg-fg-muted', icon: Moon, tone: 'neutral' as const },
}

export default function RoutinePage() {
  const data = useData()
  const actions = useActions()
  const now = useNow()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { run } = useAsyncAction()
  const { start } = useWorkoutHandlers()
  const weekStartsOn = data.user.preferences.weekStartsOn
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), weekStartsOn))
  const [group, setGroup] = useState('')
  const [form, setForm] = useState<{ open: boolean; item?: ScheduleItem | null; dateKey?: string }>({ open: false })
  const [moving, setMoving] = useState<ScheduleOccurrence | null>(null)
  const today = toDateKey(now)

  const days = useMemo(() => summarizeDays(weekDays(anchor, weekStartsOn), data), [anchor, weekStartsOn, data])
  const groups = useMemo(() => {
    const set = new Set<string>()
    data.schedule.forEach((i) => i.muscleGroup && set.add(i.muscleGroup))
    return [...set].sort()
  }, [data.schedule])

  const filtered = (d: DaySummary) => (group ? d.occurrences.filter((o) => o.item.muscleGroup === group) : d.occurrences)
  const weekSummary = useMemo(() => {
    const occ = days.flatMap((d) => d.occurrences)
    const byGroup = new Map<string, number>()
    occ.filter((o) => o.item.type === 'workout').forEach((o) => byGroup.set(o.item.muscleGroup ?? 'Sem grupo', (byGroup.get(o.item.muscleGroup ?? 'Sem grupo') ?? 0) + 1))
    return {
      workouts: occ.filter((o) => o.item.type === 'workout').length,
      rest: days.filter((d) => d.isRest).length,
      trained: days.filter((d) => d.sessions.length > 0).length,
      byGroup: [...byGroup.entries()].sort((a, b) => b[1] - a[1]),
    }
  }, [days])

  const isCurrentWeek = toDateKey(anchor) === toDateKey(startOfWeek(now, weekStartsOn))

  const deleteOcc = async (o: ScheduleOccurrence) => {
    const weekly = o.item.recurrence === 'weekly'
    const choice = await confirm({
      title: 'Remover da rotina?',
      description: weekly ? `"${o.item.title}" se repete toda ${formatWeekdayLong(o.start).toLowerCase()}.` : `"${o.item.title}" será removido da agenda.`,
      confirmLabel: weekly ? 'Somente esta semana' : 'Remover',
      altLabel: weekly ? 'Todas as semanas' : undefined,
      tone: 'danger',
    })
    if (!choice) return
    await run(() => actions.deleteScheduleOccurrence(o.item.id, o.dateKey, choice === 'alt' ? 'all' : 'single'), { success: 'Removido da rotina' })
  }

  const renderOcc = (o: ScheduleOccurrence, dayHasSession: boolean) => {
    const st = typeStyle[o.item.type]
    const Icon = st.icon
    const workout = o.item.workoutId ? data.workouts.find((w) => w.id === o.item.workoutId) : undefined
    const done = o.item.type === 'workout' && dayHasSession && data.sessions.some((s) => s.status === 'completed' && s.workoutId === o.item.workoutId && toDateKey(s.finishedAt!) === o.dateKey)
    const canStart = o.item.type === 'workout' && workout && !workout.archivedAt && o.dateKey === today && !done
    return (
      <li key={o.item.id + o.dateKey} className={cn('group relative overflow-hidden rounded-xl border border-line bg-card transition-colors hover:bg-card-hover', o.item.type === 'rest' && 'bg-bg-2')}>
        <span className={cn('absolute inset-y-0 left-0 w-1', st.bar)} aria-hidden="true" />
        <div className="relative py-3 pl-4 pr-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 pr-7 text-xs text-fg-muted">
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {o.item.type === 'rest' ? 'Dia inteiro' : `${formatTime(o.start)}${o.end ? `–${formatTime(o.end)}` : ''}`}
            </p>
            <p className={cn('mt-1 text-sm font-medium leading-snug', done ? 'text-fg-2' : 'text-fg')}>{o.item.title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {done && <Badge tone="success" icon={<Check />}>Feito</Badge>}
              {o.item.muscleGroup && <Badge tone={st.tone}>{o.item.muscleGroup}</Badge>}
              {o.item.recurrence === 'weekly' && <Repeat className="size-3.5 text-fg-muted" aria-label="Repete toda semana" />}
              {o.item.reminderMinutes != null && <Bell className="size-3.5 text-fg-muted" aria-label={`Lembrete ${o.item.reminderMinutes} min antes`} />}
              {o.item.type === 'workout' && !workout && <Badge tone="warning">Sem ficha</Badge>}
            </div>
            {canStart && (
              <Button size="sm" fullWidth className="mt-3 h-8" leftIcon={<Play className="size-3.5" />} onClick={() => void start(workout!)}>
                Iniciar
              </Button>
            )}
          </div>
          <div className="absolute right-1 top-1.5">
          <Dropdown
            items={[
              ...(workout ? [{ label: 'Ver ficha', icon: <Dumbbell />, onSelect: () => navigate(`/treinos/${workout.id}`) }] : []),
              { label: 'Editar', icon: <Pencil />, onSelect: () => setForm({ open: true, item: o.item, dateKey: o.dateKey }) },
              ...(o.item.type !== 'rest' ? [{ label: 'Reagendar', icon: <CalendarClock />, onSelect: () => setMoving(o) }] : []),
              { label: 'Remover', icon: <Trash2 />, danger: true, onSelect: () => void deleteOcc(o) },
            ]}
            trigger={(p) => (
              <Button {...p} variant="ghost" size="sm" iconOnly aria-label={`Ações para ${o.item.title} em ${formatLongDate(o.start)}`} className="size-8">
                <MoreVertical className="size-4" />
              </Button>
            )}
          />
          </div>
        </div>
      </li>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Minha rotina"
        description="Planeje treinos, atividades e descansos da semana. Itens semanais se repetem automaticamente."
        actions={
          <Button leftIcon={<Plus className="size-4" />} onClick={() => setForm({ open: true, item: null, dateKey: today >= toDateKey(days[0].date) && today <= toDateKey(days[6].date) ? today : toDateKey(days[0].date) })}>
            Adicionar à rotina
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="secondary" iconOnly aria-label="Semana anterior" onClick={() => setAnchor((a) => addDays(a, -7))}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="secondary" iconOnly aria-label="Próxima semana" onClick={() => setAnchor((a) => addDays(a, 7))}>
            <ChevronRight className="size-4" />
          </Button>
          <p className="ml-1 text-sm font-semibold text-fg" aria-live="polite">
            {formatShortDate(days[0].date)} – {formatShortDate(days[6].date)}
          </p>
          {!isCurrentWeek && (
            <Button variant="ghost" size="sm" onClick={() => setAnchor(startOfWeek(new Date(), weekStartsOn))}>
              Hoje
            </Button>
          )}
        </div>
        <div className="sm:w-60">
          <label htmlFor="group-filter" className="sr-only">
            Filtrar por grupo muscular
          </label>
          <Select id="group-filter" className="h-10" value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Todos os grupos musculares" options={groups.map((g) => ({ value: g, label: g }))} />
        </div>
      </div>

      <div className="space-y-6">
        {/* Week board: 7 columns on large screens, stacked days on mobile */}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7 xl:gap-2.5">
          {days.map((d) => {
            const occs = filtered(d)
            const isToday = d.key === today
            const pendingTasks = d.tasks.filter((t) => t.status === 'pending').length
            return (
              <section
                key={d.key}
                aria-label={formatLongDate(d.date)}
                className={cn('flex min-h-0 flex-col rounded-card border p-2.5 xl:min-h-[340px]', isToday ? 'border-primary/50 bg-primary/[0.06]' : 'border-line bg-surface')}
              >
                <header className="flex items-center justify-between gap-2 px-1.5 pb-2.5 pt-1">
                  <div className="flex items-baseline gap-2 xl:flex-col xl:gap-0">
                    <span className={cn('text-xs font-medium', isToday ? 'text-primary' : 'text-fg-muted')}>
                      <span className="xl:hidden">{formatWeekdayLong(d.date)}</span>
                      <span className="hidden xl:inline">{formatWeekdayShort(d.date)}</span>
                    </span>
                    <span className="tabular text-lg font-semibold text-fg">{d.date.getDate()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {isToday && <Badge tone="primary" className="xl:hidden">Hoje</Badge>}
                    <Button variant="ghost" size="sm" iconOnly className="size-8" aria-label={`Adicionar em ${formatLongDate(d.date)}`} onClick={() => setForm({ open: true, item: null, dateKey: d.key })}>
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </header>
                {occs.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setForm({ open: true, item: null, dateKey: d.key })}
                    className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line-strong px-2 py-5 text-xs text-fg-muted transition-colors hover:border-primary/50 hover:text-fg-2"
                  >
                    Livre
                  </button>
                ) : (
                  <ul className="flex flex-col gap-2">{occs.map((o) => renderOcc(o, d.sessions.length > 0))}</ul>
                )}
                {d.tasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate(`/tarefas?periodo=semana`)}
                    className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-fg-2 hover:bg-card"
                  >
                    <ListChecks className="size-3.5 text-accent" aria-hidden="true" />
                    {pendingTasks ? `${pendingTasks} tarefa(s) pendente(s)` : `${d.tasks.length} tarefa(s) concluída(s)`}
                  </button>
                )}
              </section>
            )
          })}
        </div>

        <aside className="grid gap-4 md:grid-cols-[1fr_320px]">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <CalendarRange className="size-4 text-primary" aria-hidden="true" /> Resumo da semana
            </h2>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { l: 'Planejados', v: weekSummary.workouts },
                { l: 'Realizados', v: weekSummary.trained },
                { l: 'Descansos', v: weekSummary.rest },
              ].map((x) => (
                <div key={x.l} className="rounded-lg bg-bg-2 px-2 py-3">
                  <dd className="tabular text-xl font-semibold text-fg">{x.v}</dd>
                  <dt className="text-[11px] text-fg-muted">{x.l}</dt>
                </div>
              ))}
            </dl>
            <h3 className="mb-2 mt-5 text-xs font-medium text-fg-muted">Por grupo muscular</h3>
            {weekSummary.byGroup.length === 0 ? (
              <p className="text-[13px] text-fg-muted">Nenhum treino planejado nesta semana.</p>
            ) : (
              <ul className="space-y-2">
                {weekSummary.byGroup.map(([g, n]) => (
                  <li key={g}>
                    <button
                      type="button"
                      onClick={() => setGroup(group === g ? '' : g)}
                      aria-pressed={group === g}
                      className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors', group === g ? 'bg-primary/14 text-fg' : 'text-fg-2 hover:bg-card-hover')}
                    >
                      <span>{g}</span>
                      <span className="tabular text-xs font-semibold">{n}x</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <Clock className="size-4 text-primary" aria-hidden="true" /> Legenda
            </h2>
            <ul className="mt-3 space-y-2 text-[13px] text-fg-2">
              <li className="flex items-center gap-2"><span className="h-3 w-1 rounded bg-primary" aria-hidden="true" /> Treino</li>
              <li className="flex items-center gap-2"><span className="h-3 w-1 rounded bg-cyan" aria-hidden="true" /> Atividade</li>
              <li className="flex items-center gap-2"><span className="h-3 w-1 rounded bg-fg-muted" aria-hidden="true" /> Descanso</li>
              <li className="flex items-center gap-2"><Repeat className="size-3.5 text-fg-muted" aria-hidden="true" /> Repete toda semana</li>
              <li className="flex items-center gap-2"><Bell className="size-3.5 text-fg-muted" aria-hidden="true" /> Com lembrete</li>
            </ul>
          </Card>
        </aside>
      </div>

      {data.schedule.length === 0 && (
        <Card>
          <EmptyState
            icon={<CalendarRange />}
            title="Sua rotina está vazia"
            description="Adicione seus dias de treino e descanso. Itens semanais se repetem automaticamente."
            action={<Button onClick={() => setForm({ open: true, item: null, dateKey: today })}>Planejar primeiro treino</Button>}
          />
        </Card>
      )}

      <ScheduleFormModal open={form.open} item={form.item} dateKey={form.dateKey} onClose={() => setForm({ open: false })} />
      <RescheduleModal occurrence={moving} onClose={() => setMoving(null)} />
    </div>
  )
}
