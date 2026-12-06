import { Timer } from 'lucide-react'
import { Badge } from '@/components/ui'
import { formatClock } from '@/lib/date'
import { useWeightUnit } from '@/hooks/usePreferences'
import type { WorkoutExercise } from '@/types'

/** Read-only planned exercise row (sets × reps, load, rest, notes). */
export function ExerciseCard({ index, name, muscleGroup, item }: { index: number; name: string; muscleGroup?: string; item: WorkoutExercise }) {
  const { format } = useWeightUnit()
  return (
    <li className="flex items-start gap-4 rounded-xl border border-line bg-bg-2 p-4">
      <span className="tabular grid size-9 shrink-0 place-items-center rounded-lg bg-card text-sm font-semibold text-fg-2">{index + 1}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-fg">{name}</p>
          {muscleGroup && <Badge>{muscleGroup}</Badge>}
        </div>
        <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-fg-2">
          <div className="flex gap-1">
            <dt className="text-fg-muted">Séries × reps</dt>
            <dd className="tabular font-medium text-fg">
              {item.plannedSets} × {item.plannedReps}
            </dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-fg-muted">Carga</dt>
            <dd className="tabular font-medium text-fg">{item.plannedWeight !== undefined ? format(item.plannedWeight) : 'Livre'}</dd>
          </div>
          <div className="flex items-center gap-1">
            <dt className="flex items-center gap-1 text-fg-muted">
              <Timer className="size-3.5" aria-hidden="true" /> Descanso
            </dt>
            <dd className="tabular font-medium text-fg">{formatClock(item.restSeconds)}</dd>
          </div>
        </dl>
        {item.notes && <p className="mt-2 text-[13px] text-fg-muted">{item.notes}</p>}
      </div>
    </li>
  )
}
