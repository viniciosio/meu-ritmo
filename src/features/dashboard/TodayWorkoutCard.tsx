import { CalendarPlus, CheckCircle2, Dumbbell, Moon, Play } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui'
import { formatDuration, formatRelativeDay, formatTime } from '@/lib/date'
import { workoutStats, exerciseName } from '@/services/workouts'
import { sessionProgress } from '@/services/sessions'
import { sessionVolume } from '@/services/metrics'
import { useWorkoutHandlers } from '@/components/workouts/useWorkoutHandlers'
import { useWeightUnit } from '@/hooks/usePreferences'
import { useData } from '@/store/StoreProvider'
import { workoutCover } from '@/services/workoutCovers'
import { CoverImage } from '@/components/workouts/CoverImage'
import type { ScheduleOccurrence, Workout, WorkoutSession } from '@/types'

interface Props {
  running?: WorkoutSession
  todayOccurrences: ScheduleOccurrence[]
  doneToday: WorkoutSession[]
  next?: ScheduleOccurrence
  upcoming?: ScheduleOccurrence[]
  workouts: Workout[]
}

const label = 'text-[13px] text-on-primary/70'
const title = 'mt-1 text-[26px] font-semibold leading-tight tracking-[-0.01em] text-on-primary sm:text-[30px]'

/**
 * The day's main action, drawn like the gym's whiteboard: the plan of today's workout,
 * exercise by exercise, on flat lime. The one bright element of the dashboard.
 */
export function TodayWorkoutCard({ running, todayOccurrences, doneToday, next, upcoming = [], workouts }: Props) {
  const { start, pending } = useWorkoutHandlers()
  const { format } = useWeightUnit()
  const { exercises } = useData()
  let photoWorkout: Workout | undefined
  const planned = todayOccurrences.filter((o) => o.item.type === 'workout')
  const pendingPlan = planned.find((o) => !doneToday.some((s) => s.workoutId && s.workoutId === o.item.workoutId))
  const rest = todayOccurrences.find((o) => o.item.type === 'rest')
  const workoutOf = (o?: ScheduleOccurrence) => (o?.item.workoutId ? workouts.find((w) => w.id === o.item.workoutId) : undefined)

  const board = (w: Workout) => {
    const rows = [...w.exercises].sort((a, b) => a.order - b.order)
    return (
      <ol className="mt-5 divide-y divide-black/10 border-y border-black/10">
        {rows.slice(0, 5).map((e, i) => (
          <li key={e.id} className="grid grid-cols-[20px_1fr_auto] items-baseline gap-3 py-2.5 text-sm text-on-primary">
            <span className="tabular text-on-primary/55">{i + 1}</span>
            <span className="truncate font-medium">{exerciseName(exercises, e.exerciseId)}</span>
            <span className="tabular text-on-primary/75">
              {e.plannedSets} × {e.plannedReps}
              {e.plannedWeight !== undefined ? ` · ${format(e.plannedWeight)}` : ''}
            </span>
          </li>
        ))}
        {rows.length > 5 && <li className="py-2 text-[13px] text-on-primary/65">+{rows.length - 5} exercícios</li>}
      </ol>
    )
  }

  let content: React.ReactNode
  if (running) {
    photoWorkout = workouts.find((w) => w.id === running.workoutId)
    const p = sessionProgress(running)
    content = (
      <>
        <p className={label}>Em andamento desde {formatTime(running.startedAt)}</p>
        <h2 className={title}>{running.workoutName}</h2>
        <div className="mt-5 max-w-sm">
          <div className="mb-2 flex justify-between text-sm text-on-primary/80">
            <span>Séries concluídas</span>
            <span className="tabular font-medium text-on-primary">
              {p.done} de {p.total}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-black/15" role="progressbar" aria-label="Progresso da sessão" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.done}>
            <div className="h-full rounded-full bg-on-primary" style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="mt-6">
          <ButtonLink to={`/treinos/sessao/${running.id}`} size="lg" variant="inverse" leftIcon={<Play className="size-4" />}>
            Continuar treino
          </ButtonLink>
        </div>
      </>
    )
  } else if (pendingPlan) {
    const w = workoutOf(pendingPlan)
    photoWorkout = w
    const stats = w ? workoutStats(w) : null
    content = (
      <>
        <p className={label}>
          Treino de hoje · {formatTime(pendingPlan.start)}
          {stats ? ` · cerca de ${stats.estMinutes} min` : ''}
        </p>
        <h2 className={title}>{w?.name ?? pendingPlan.item.title}</h2>
        {w && w.exercises.length > 0 && board(w)}
        <div className="mt-6 flex flex-wrap gap-2">
          {w && !w.archivedAt ? (
            <Button size="lg" variant="inverse" loading={pending} onClick={() => void start(w)} leftIcon={<Play className="size-4" />}>
              Iniciar treino
            </Button>
          ) : (
            <ButtonLink to="/rotina" size="lg" variant="inverse">
              Vincular uma ficha
            </ButtonLink>
          )}
          {w && (
            <ButtonLink to={`/treinos/${w.id}`} size="lg" variant="ghostInverse">
              Ver ficha
            </ButtonLink>
          )}
        </div>
      </>
    )
  } else if (doneToday.length) {
    const s = doneToday[doneToday.length - 1]
    photoWorkout = workouts.find((w) => w.id === s.workoutId)
    content = (
      <>
        <p className={`${label} flex items-center gap-1.5`}>
          <CheckCircle2 className="size-4" aria-hidden="true" /> Treino finalizado
        </p>
        <h2 className={title}>{s.workoutName}</h2>
        <p className="mt-2 text-sm text-on-primary/80">
          {formatDuration(s.durationSeconds ?? 0)} · volume {format(sessionVolume(s))}
        </p>
        <p className="mt-4 text-sm text-on-primary/75">
          {next ? `Próximo: ${next.item.title}, ${formatRelativeDay(next.start).toLowerCase()} às ${formatTime(next.start)}` : 'Registre as tarefas do dia para fechar a rotina'}
        </p>
        <div className="mt-6">
          <ButtonLink to="/progresso" size="lg" variant="inverse">
            Ver progresso
          </ButtonLink>
        </div>
      </>
    )
  } else if (rest) {
    content = (
      <>
        <p className={`${label} flex items-center gap-1.5`}>
          <Moon className="size-4" aria-hidden="true" /> Descanso programado
        </p>
        <h2 className={title}>Dia de recuperação</h2>
        <p className="mt-2 max-w-md text-sm text-on-primary/80">
          Descanso também faz parte do plano.{next ? ` Próximo treino: ${next.item.title}, ${formatRelativeDay(next.start).toLowerCase()} às ${formatTime(next.start)}.` : ''}
        </p>
        <div className="mt-6">
          <ButtonLink to="/tarefas" size="lg" variant="inverse">
            Ver tarefas de hoje
          </ButtonLink>
        </div>
      </>
    )
  } else {
    content = (
      <>
        <p className={label}>Hoje</p>
        <h2 className={title}>Nenhum treino programado</h2>
        <p className="mt-2 max-w-md text-sm text-on-primary/80">
          {next
            ? `Próximo na agenda: ${next.item.title}, ${formatRelativeDay(next.start).toLowerCase()} às ${formatTime(next.start)}`
            : workouts.length
              ? 'Escolha uma ficha para treinar agora ou planeje a semana'
              : 'Crie sua primeira ficha de treino para começar'}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <ButtonLink to={workouts.length ? '/treinos' : '/treinos/novo'} size="lg" variant="inverse" leftIcon={<Dumbbell className="size-4" />}>
            {workouts.length ? 'Escolher treino' : 'Criar treino'}
          </ButtonLink>
          <ButtonLink to="/rotina" size="lg" variant="ghostInverse" leftIcon={<CalendarPlus className="size-4" />}>
            Planejar semana
          </ButtonLink>
        </div>
      </>
    )
  }

  const cover = photoWorkout ? workoutCover(photoWorkout, exercises) : undefined
  return (
    <section aria-label="Treino de hoje" className="flex h-full flex-col gap-6 rounded-card bg-primary p-6 sm:p-8 lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col">
        <div>{content}</div>
        {upcoming.length > 0 && (
          <div className="mt-auto hidden pt-8 sm:block">
            <p className="mb-2 text-[13px] text-on-primary/65">Próximos na agenda</p>
            <ul className="grid gap-3 border-t border-black/10 pt-3 sm:grid-cols-3">
              {upcoming.slice(0, 3).map((o) => (
                <li key={o.item.id + o.dateKey} className="min-w-0">
                  <p className="tabular text-xs text-on-primary/65">
                    {formatRelativeDay(o.start)} · {formatTime(o.start)}
                  </p>
                  <p className="truncate text-sm font-medium text-on-primary">{o.item.title}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {cover && <CoverImage cover={cover} eager className="order-first h-44 w-full shrink-0 rounded-xl sm:h-56 lg:order-none lg:h-auto lg:w-[38%]" />}
    </section>
  )
}
