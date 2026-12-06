import { Link, useNavigate } from 'react-router-dom'
import { Archive, ArchiveRestore, Copy, Dumbbell, Layers, MoreVertical, Pencil, Play, Timer, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Dropdown } from '@/components/ui'
import { formatRelativeDay } from '@/lib/date'
import { workoutStats } from '@/services/workouts'
import { workoutCover } from '@/services/workoutCovers'
import { useData } from '@/store/StoreProvider'
import { CoverImage } from './CoverImage'
import type { Workout } from '@/types'
import { useWorkoutHandlers } from './useWorkoutHandlers'

export function WorkoutCard({ workout, lastDoneAt, running }: { workout: Workout; lastDoneAt?: string; running?: boolean }) {
  const { start, duplicate, toggleArchive, remove, pending } = useWorkoutHandlers()
  const stats = workoutStats(workout)
  const navigate = useNavigate()
  const { exercises } = useData()
  return (
    <Card interactive className="group relative flex flex-col overflow-hidden">
      <CoverImage cover={workoutCover(workout, exercises)} className="aspect-[16/9] w-full" />
      <div className="absolute right-3 top-3 z-10">
        <Dropdown
          items={[
            { label: 'Editar', icon: <Pencil />, onSelect: () => navigate(`/treinos/${workout.id}/editar`) },
            { label: 'Duplicar', icon: <Copy />, onSelect: () => void duplicate(workout) },
            workout.archivedAt
              ? { label: 'Restaurar', icon: <ArchiveRestore />, onSelect: () => void toggleArchive(workout) }
              : { label: 'Arquivar', icon: <Archive />, onSelect: () => void toggleArchive(workout) },
            { label: 'Excluir', icon: <Trash2 />, danger: true, onSelect: () => void remove(workout) },
          ]}
          trigger={(p) => (
            <Button {...p} variant="ghost" size="sm" iconOnly aria-label={`Ações para ${workout.name}`} className="bg-black/55 text-white backdrop-blur-sm hover:bg-black/70 hover:text-white">
              <MoreVertical className="size-4" />
            </Button>
          )}
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Link
          to={`/treinos/${workout.id}`}
          className="text-base font-semibold text-fg after:absolute after:inset-0 after:rounded-card hover:text-primary focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
        >
          {workout.name}
        </Link>
        {workout.description && <p className="mt-1 line-clamp-2 text-[13px] text-fg-2">{workout.description}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {workout.muscleGroup && <Badge tone="primary">{workout.muscleGroup}</Badge>}
          {workout.source && <Badge tone="cyan">Treino pronto</Badge>}
          {workout.archivedAt && <Badge>Arquivado</Badge>}
          {workout.demo && <Badge tone="accent">Exemplo</Badge>}
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
          <div>
            <dt className="sr-only">Exercícios</dt>
            <dd className="tabular flex items-center justify-center gap-1 text-sm font-semibold text-fg">
              <Dumbbell className="size-3.5 text-fg-muted" aria-hidden="true" /> {stats.exercises}
            </dd>
            <span className="text-[11px] text-fg-muted" aria-hidden="true">exercícios</span>
          </div>
          <div>
            <dt className="sr-only">Séries</dt>
            <dd className="tabular flex items-center justify-center gap-1 text-sm font-semibold text-fg">
              <Layers className="size-3.5 text-fg-muted" aria-hidden="true" /> {stats.totalSets}
            </dd>
            <span className="text-[11px] text-fg-muted" aria-hidden="true">séries</span>
          </div>
          <div>
            <dt className="sr-only">Duração estimada</dt>
            <dd className="tabular flex items-center justify-center gap-1 text-sm font-semibold text-fg">
              <Timer className="size-3.5 text-fg-muted" aria-hidden="true" /> ~{stats.estMinutes}
            </dd>
            <span className="text-[11px] text-fg-muted" aria-hidden="true">min</span>
          </div>
        </dl>
      </div>
      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-line px-5 py-3">
        <span className="text-xs text-fg-muted">{lastDoneAt ? `Último: ${formatRelativeDay(lastDoneAt).toLowerCase()}` : 'Ainda não realizado'}</span>
        {!workout.archivedAt && (
          <Button size="sm" leftIcon={<Play className="size-3.5" />} onClick={() => void start(workout)} loading={pending} disabled={!workout.exercises.length}>
            {running ? 'Continuar' : 'Iniciar'}
          </Button>
        )}
      </div>
    </Card>
  )
}
