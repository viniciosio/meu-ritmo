import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, CheckCircle2, Clock, Flame, History, ListChecks, Plus, Target, TrendingUp } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { useNow } from '@/hooks/useNow'
import { useWeightUnit } from '@/hooks/usePreferences'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { COVERS, HERO_COVER_IDS, workoutCover } from '@/services/workoutCovers'
import { weekNumber } from '@/lib/week'
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, ProgressBar } from '@/components/ui'
import { MetricCard } from '@/components/dashboard/MetricCard'
import { WeeklyCalendar } from '@/components/routine/WeeklyCalendar'
import { ChartCard } from '@/components/charts/ChartCard'
import { BarFrequencyChart } from '@/components/charts/BarFrequencyChart'
import { TaskItem } from '@/components/tasks/TaskItem'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { useTaskHandlers } from '@/components/tasks/useTaskHandlers'
import { TodayWorkoutCard } from './TodayWorkoutCard'
import { addDays, formatDuration, formatLongDate, formatRelativeDay, formatShortDate, formatTime, startOfWeek, toDateKey, weekDays, endOfWeek } from '@/lib/date'
import { expandSchedule } from '@/services/schedule'
import { summarizeDays } from '@/services/calendar'
import { activeStreak, completedSessions, goalProgress, sessionVolume, sessionsInRange, taskProgress, weeklyFrequency } from '@/services/metrics'
import { sortTasks, taskDateKey, visibleTasks } from '@/services/tasks'
import { SCHEDULE_TYPE_LABEL } from '@/services/schedule'

export default function DashboardPage() {
  const data = useData()
  const now = useNow()
  const { format } = useWeightUnit()
  const { toggle, remove } = useTaskHandlers()
  const weekStartsOn = data.user.preferences.weekStartsOn
  const today = toDateKey(now)
  const [selectedDay, setSelectedDay] = useState(today)
  const [taskModal, setTaskModal] = useState<{ open: boolean; task?: (typeof data.tasks)[number] | null }>({ open: false })

  const m = useMemo(() => {
    const weekFrom = startOfWeek(now, weekStartsOn)
    const weekTo = endOfWeek(now, weekStartsOn)
    const days = summarizeDays(weekDays(now, weekStartsOn), data)
    const todayOccs = expandSchedule(data.schedule, today, today)
    const upcoming = expandSchedule(data.schedule.filter((i) => i.type === 'workout'), today, toDateKey(addDays(now, 14))).filter(
      (o) => o.start > now && o.dateKey !== today,
    )
    const agenda = expandSchedule(data.schedule.filter((i) => i.type !== 'rest'), today, toDateKey(addDays(now, 7))).filter((o) => o.start > now)
    const done = completedSessions(data.sessions)
    const doneToday = done.filter((s) => toDateKey(s.finishedAt!) === today)
    const weekSessions = sessionsInRange(data.sessions, weekFrom, weekTo)
    const weeklyGoal = data.goals.find((g) => g.metric === 'workouts_per_week' && g.status === 'active')
    const plannedThisWeek = days.filter((d) => d.hasWorkout).length
    const weekTarget = weeklyGoal?.target ?? (plannedThisWeek || undefined)
    const todayTasks = sortTasks(visibleTasks(data.tasks).filter((t) => taskDateKey(t) === today))
    const todayTp = taskProgress(data.tasks, new Date(now.getFullYear(), now.getMonth(), now.getDate()), new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59))
    const activeGoals = data.goals.filter((g) => g.status === 'active')
    const goalsWithProgress = activeGoals.map((g) => ({ goal: g, p: goalProgress(g, data.sessions, weekStartsOn, now) }))
    const freq = weeklyFrequency(data.sessions, 8, weekStartsOn, now)
    const recent = [...done].sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!)).slice(0, 5)
    return {
      days,
      todayOccs,
      next: upcoming[0],
      agenda,
      doneToday,
      weekSessions,
      weekTarget,
      weeklyGoal,
      todayTasks,
      todayTp,
      goalsWithProgress,
      freq,
      recent,
      streak: activeStreak(data.sessions, data.schedule, now),
      weekMinutes: Math.round(weekSessions.reduce((s, x) => s + (x.durationSeconds ?? 0), 0) / 60),
    }
  }, [data, now, today, weekStartsOn])

  const running = data.sessions.find((s) => s.status === 'in_progress')
  // Header photo: today's planned workout when there is one, otherwise a different training shot each day
  const todayWorkout = m.todayOccs
    .map((o) => (o.item.type === 'workout' && o.item.workoutId ? data.workouts.find((w) => w.id === o.item.workoutId) : undefined))
    .find(Boolean)
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000)
  // Header photo rotates daily and never repeats the photo of today's workout card
  const todayCoverId = todayWorkout ? workoutCover(todayWorkout, data.exercises)?.id : undefined
  const heroIds = HERO_COVER_IDS.filter((id) => id !== todayCoverId)
  const heroPhoto = COVERS.find((c) => c.id === heroIds[dayOfYear % heroIds.length])
  const selected = m.days.find((d) => d.key === selectedDay) ?? m.days.find((d) => d.key === today)
  const hasFreq = m.freq.some((b) => b.count > 0)
  const pendingToday = m.todayTasks.filter((t) => t.status === 'pending')

  return (
    <div className="space-y-6 lg:space-y-8">
      <DashboardHeader
        photo={heroPhoto}
        eyebrow={`Semana ${weekNumber(now)}`}
        title={formatLongDate(now)}
        description={
          pendingToday.length
            ? `${pendingToday.length} ${pendingToday.length === 1 ? 'tarefa pendente' : 'tarefas pendentes'} hoje`
            : m.todayTasks.length
              ? 'Todas as tarefas de hoje concluídas'
              : 'Nenhuma tarefa para hoje'
        }
        actions={
          <Button variant="secondary" leftIcon={<Plus className="size-4" />} onClick={() => setTaskModal({ open: true, task: null })}>
            Nova tarefa
          </Button>
        }
      />

      {/* 1 — Today's main action + today's tasks */}
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-7 xl:col-span-8">
          <TodayWorkoutCard running={running} todayOccurrences={m.todayOccs} doneToday={m.doneToday} next={m.next} upcoming={m.agenda} workouts={data.workouts} />
        </div>
        <Card className="flex flex-col lg:col-span-5 xl:col-span-4">
          <div className="p-5 pb-3 sm:p-6 sm:pb-3">
            <CardHeader
              title="Tarefas de hoje"
              subtitle={m.todayTasks.length ? `${m.todayTp.done} de ${m.todayTp.total} concluídas` : undefined}
              icon={<ListChecks />}
              action={
                <Button variant="ghost" size="sm" iconOnly aria-label="Adicionar tarefa para hoje" onClick={() => setTaskModal({ open: true, task: null })}>
                  <Plus className="size-4" />
                </Button>
              }
            />
            {m.todayTasks.length > 0 && <ProgressBar className="mt-4" value={m.todayTp.done} max={m.todayTp.total} label="Tarefas de hoje concluídas" tone="success" size="sm" />}
          </div>
          <div className="flex-1 px-3 pb-3">
            {m.todayTasks.length === 0 ? (
              <EmptyState
                compact
                icon={<ListChecks />}
                title="Nenhuma tarefa por aqui"
                description="Adicione aquecimento, cardio ou qualquer lembrete do dia."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setTaskModal({ open: true, task: null })}>
                    Adicionar primeira tarefa
                  </Button>
                }
              />
            ) : (
              <ul className="max-h-[300px] space-y-0.5 overflow-y-auto scrollbar-thin">
                {m.todayTasks.map((t) => (
                  <li key={t.id}>
                    <TaskItem task={t} showDate={false} compact onToggle={toggle} onEdit={(task) => setTaskModal({ open: true, task })} onDelete={remove} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-t border-line px-5 py-3">
            <Link to="/tarefas" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
              Ver todas as tarefas <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>

      {/* 2 — Week indicators */}
      <section aria-label="Indicadores da semana" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard
          label="Treinos na semana"
          icon={<TrendingUp />}
          value={m.weekSessions.length}
          suffix={m.weekTarget ? `/ ${m.weekTarget}` : undefined}
          to="/progresso"
          footer={
            m.weekTarget ? (
              <ProgressBar value={m.weekSessions.length} max={m.weekTarget} label="Treinos realizados na semana" size="sm" />
            ) : (
              <p className="text-xs text-fg-muted">Defina uma meta semanal em Metas</p>
            )
          }
          hint={m.weekTarget ? (m.weeklyGoal ? 'Meta semanal' : 'Treinos planejados na rotina') : undefined}
        />
        <MetricCard
          label="Tarefas de hoje"
          icon={<CheckCircle2 />}
          tone="success"
          value={m.todayTp.done}
          suffix={`/ ${m.todayTp.total}`}
          hint={m.todayTp.pending ? `${m.todayTp.pending} pendente(s)` : m.todayTp.total ? 'Tudo concluído' : 'Nenhuma tarefa hoje'}
          to="/tarefas"
        />
        <MetricCard
          label="Sequência ativa"
          icon={<Flame />}
          tone="accent"
          value={m.streak}
          suffix={m.streak === 1 ? 'dia' : 'dias'}
          hint="Dias seguidos treinando ou em descanso planejado"
        />
        <MetricCard
          label="Tempo na semana"
          icon={<Clock />}
          tone="cyan"
          value={m.weekMinutes >= 60 ? formatDuration(m.weekMinutes * 60) : m.weekMinutes}
          suffix={m.weekMinutes >= 60 ? undefined : 'min'}
          hint="Soma das sessões finalizadas"
        />
      </section>

      {/* 3 — Calendar + goals */}
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <Card className="min-w-0 lg:col-span-7 xl:col-span-8">
          <div className="p-5 sm:p-6">
            <CardHeader
              title="Esta semana"
              subtitle={`${formatShortDate(m.days[0].date)} – ${formatShortDate(m.days[6].date)}`}
              icon={<CalendarDays />}
              action={
                <ButtonLink to="/rotina" variant="ghost" size="sm">
                  Abrir rotina
                </ButtonLink>
              }
            />
            <WeeklyCalendar className="mt-5" days={m.days} selectedKey={selected?.key} onSelect={setSelectedDay} />
            {selected && (
              <div className="mt-5 rounded-xl border border-line bg-bg-2 p-4" aria-live="polite">
                <p className="mb-3 text-[13px] font-medium text-fg-2">{formatRelativeDay(selected.date, now)} · {formatLongDate(selected.date)}</p>
                {selected.occurrences.length === 0 && selected.tasks.length === 0 && selected.sessions.length === 0 ? (
                  <p className="text-sm text-fg-muted">Nada planejado para este dia.</p>
                ) : (
                  <ul className="space-y-2">
                    {selected.sessions.map((s) => (
                      <li key={s.id} className="flex items-center gap-3 text-sm">
                        <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
                        <span className="tabular w-12 shrink-0 text-fg-muted">{formatTime(s.finishedAt!)}</span>
                        <span className="min-w-0 truncate text-fg">{s.workoutName}</span>
                        <Badge tone="success" className="ml-auto">Realizado</Badge>
                      </li>
                    ))}
                    {selected.occurrences.map((o) => (
                      <li key={o.item.id + o.dateKey} className="flex items-center gap-3 text-sm">
                        <span className={`size-2 shrink-0 rounded-full ${o.item.type === 'workout' ? 'bg-primary' : o.item.type === 'rest' ? 'bg-fg-muted' : 'bg-cyan'}`} aria-hidden="true" />
                        <span className="tabular w-12 shrink-0 text-fg-muted">{o.item.type === 'rest' ? '—' : formatTime(o.start)}</span>
                        <span className="min-w-0 truncate text-fg">{o.item.title}</span>
                        <Badge className="ml-auto">{SCHEDULE_TYPE_LABEL[o.item.type]}</Badge>
                      </li>
                    ))}
                    {selected.tasks.map((t) => (
                      <li key={t.id} className="flex items-center gap-3 text-sm">
                        <span className="size-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                        <span className="tabular w-12 shrink-0 text-fg-muted">{t.hasTime ? formatTime(t.scheduledAt) : '—'}</span>
                        <span className={`min-w-0 truncate ${t.status === 'completed' ? 'text-fg-muted line-through' : 'text-fg'}`}>{t.title}</span>
                        <Badge tone={t.status === 'completed' ? 'success' : 'neutral'} className="ml-auto">
                          {t.status === 'completed' ? 'Feita' : 'Tarefa'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </Card>
        <Card className="flex flex-col lg:col-span-5 xl:col-span-4">
          <div className="flex-1 p-5 sm:p-6">
            <CardHeader title="Metas" subtitle={m.goalsWithProgress.length ? `${m.goalsWithProgress.length} ativa(s)` : undefined} icon={<Target />} />
            {m.goalsWithProgress.length === 0 ? (
              <EmptyState compact icon={<Target />} title="Nenhuma meta ativa" description="Defina uma frequência semanal ou um objetivo de carga." action={<ButtonLink to="/metas" size="sm" variant="secondary">Criar meta</ButtonLink>} />
            ) : (
              <ul className="mt-5 space-y-5">
                {m.goalsWithProgress.slice(0, 4).map(({ goal, p }) => (
                  <li key={goal.id}>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-medium text-fg">{goal.title}</p>
                      <span className="tabular shrink-0 text-xs text-fg-2">
                        {p.current}/{goal.target}
                        {goal.unit ? ` ${goal.unit}` : ''}
                      </span>
                    </div>
                    <ProgressBar value={p.current} max={goal.target} label={goal.title} tone={p.reached ? 'success' : 'primary'} size="sm" showValue />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {m.goalsWithProgress.length > 0 && (
            <div className="border-t border-line px-5 py-3">
              <Link to="/metas" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                Gerenciar metas <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* 4 — Frequency + recent history */}
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <ChartCard
          className="lg:col-span-7 xl:col-span-8"
          title="Frequência semanal"
          subtitle="Treinos finalizados nas últimas 8 semanas"
          empty={!hasFreq}
          emptyState={
            <EmptyState compact icon={<TrendingUp />} title="Você ainda não tem registros neste período" description="Finalize um treino para começar a ver sua frequência." />
          }
          table={{ columns: ['Semana', 'Treinos', 'Minutos'], rows: m.freq.map((b) => [`Semana de ${b.label}`, b.count, b.minutes]) }}
        >
          <BarFrequencyChart
            data={m.freq.map((b, i) => ({ label: b.label, value: b.count, title: `Semana de ${b.label}`, highlight: i === m.freq.length - 1 }))}
            valueLabel="Treinos"
            ariaLabel={`Treinos por semana: ${m.freq.map((b) => `${b.label}: ${b.count}`).join('; ')}`}
          />
          <p className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
            <span className="size-2 rounded-sm bg-primary" aria-hidden="true" /> Semana atual
          </p>
        </ChartCard>
        <Card className="flex flex-col lg:col-span-5 xl:col-span-4">
          <div className="flex-1 p-5 sm:p-6">
            <CardHeader title="Histórico recente" icon={<History />} />
            {m.recent.length === 0 ? (
              <EmptyState compact icon={<History />} title="Sem sessões finalizadas" description="Seus treinos concluídos aparecem aqui." />
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {m.recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-success/12 text-success">
                      <CheckCircle2 className="size-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">{s.workoutName}</p>
                      <p className="text-xs text-fg-muted">
                        {formatRelativeDay(s.finishedAt!, now)} · {formatDuration(s.durationSeconds ?? 0)}
                      </p>
                    </div>
                    <span className="tabular shrink-0 text-xs text-fg-2">{format(sessionVolume(s))}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {m.recent.length > 0 && (
            <div className="border-t border-line px-5 py-3">
              <Link to="/progresso#historico" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                Ver histórico completo <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </Card>
      </div>

      <TaskFormModal open={taskModal.open} task={taskModal.task} onClose={() => setTaskModal({ open: false })} defaultDateKey={today} />
    </div>
  )
}
