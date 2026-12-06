import { activeSeconds, resumeSession } from './guidedSession'
/** Workout execution: sessions record what was actually done (vs. the plan stored in the workout). */
import { createId } from '@/lib/id'
import type { Exercise, ExerciseLog, SetLog, Workout, WorkoutSession } from '@/types'

/** Last completed weight/reps for an exercise, used to prefill the next session. */
export function lastPerformance(sessions: WorkoutSession[], exerciseId: string | undefined, exerciseName: string) {
  const name = exerciseName.toLocaleLowerCase('pt-BR')
  const done = sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt))
  for (const s of done) {
    const log = s.exerciseLogs.find((l) =>
      exerciseId && l.exerciseId ? l.exerciseId === exerciseId : l.exerciseName.toLocaleLowerCase('pt-BR') === name,
    )
    const sets = log?.sets.filter((x) => x.completed)
    if (sets && sets.length) {
      const last = sets[sets.length - 1]
      return { weightKg: last.weightKg, reps: last.repsCompleted }
    }
  }
  return null
}

export function startSession(
  workout: Workout,
  library: Exercise[],
  history: WorkoutSession[],
  now = new Date(),
): WorkoutSession {
  const exerciseLogs: ExerciseLog[] = [...workout.exercises]
    .sort((a, b) => a.order - b.order)
    .map((we) => {
      const ex = library.find((e) => e.id === we.exerciseId)
      const name = ex?.name ?? 'Exercício'
      const last = lastPerformance(history, we.exerciseId, name)
      const plannedRepsNum = typeof we.plannedReps === 'number' ? we.plannedReps : parseInt(String(we.plannedReps), 10)
      const sets: SetLog[] = Array.from({ length: we.plannedSets }, (_, i) => ({
        id: createId('set'),
        setNumber: i + 1,
        repsCompleted: Number.isFinite(plannedRepsNum) ? plannedRepsNum : last?.reps,
        weightKg: we.plannedWeight ?? last?.weightKg,
        completed: false,
      }))
      return {
        id: createId('log'),
        exerciseId: we.exerciseId,
        exerciseName: name,
        muscleGroup: ex?.muscleGroup,
        plannedReps: we.plannedReps,
        plannedWeightKg: we.plannedWeight,
        restSeconds: we.restSeconds,
        notes: we.notes,
        sets,
      }
    })
  return {
    id: createId('ses'),
    workoutId: workout.id,
    workoutName: workout.name,
    muscleGroup: workout.muscleGroup,
    startedAt: now.toISOString(),
    status: 'in_progress',
    exerciseLogs,
  }
}

type SetPatch = Partial<Pick<SetLog, 'repsCompleted' | 'weightKg' | 'completed'>>

export function updateSet(session: WorkoutSession, logId: string, setId: string, patch: SetPatch, now = new Date()) {
  return {
    ...session,
    exerciseLogs: session.exerciseLogs.map((log) =>
      log.id !== logId
        ? log
        : {
            ...log,
            sets: log.sets.map((s) => {
              if (s.id !== setId) return s
              const next = { ...s, ...patch }
              if (patch.completed === true && !s.completed) next.completedAt = now.toISOString()
              if (patch.completed === false) next.completedAt = undefined
              return next
            }),
          },
    ),
  }
}

export function addSet(session: WorkoutSession, logId: string): WorkoutSession {
  return {
    ...session,
    exerciseLogs: session.exerciseLogs.map((log) => {
      if (log.id !== logId) return log
      const last = log.sets[log.sets.length - 1]
      return {
        ...log,
        sets: [
          ...log.sets,
          {
            id: createId('set'),
            setNumber: log.sets.length + 1,
            repsCompleted: last?.repsCompleted,
            weightKg: last?.weightKg,
            completed: false,
          },
        ],
      }
    }),
  }
}

export function removeSet(session: WorkoutSession, logId: string, setId: string): WorkoutSession {
  return {
    ...session,
    exerciseLogs: session.exerciseLogs.map((log) =>
      log.id !== logId
        ? log
        : { ...log, sets: log.sets.filter((s) => s.id !== setId).map((s, i) => ({ ...s, setNumber: i + 1 })) },
    ),
  }
}

export function sessionProgress(session: WorkoutSession) {
  const sets = session.exerciseLogs.flatMap((l) => l.sets)
  const done = sets.filter((s) => s.completed).length
  return { done, total: sets.length, pct: sets.length ? Math.round((done / sets.length) * 100) : 0 }
}

export function finishSession(session: WorkoutSession, now = new Date(), notes?: string): WorkoutSession {
  // Paused time is not training time.
  const resumed = resumeSession(session, now)
  const finishedAt = now.toISOString()
  return {
    ...resumed,
    status: 'completed',
    finishedAt,
    durationSeconds: activeSeconds({ ...resumed, finishedAt }),
    notes: notes?.trim() || session.notes,
    rest: undefined,
    work: undefined,
  }
}

export function abandonSession(session: WorkoutSession, now = new Date()): WorkoutSession {
  return { ...session, status: 'abandoned', finishedAt: now.toISOString() }
}
