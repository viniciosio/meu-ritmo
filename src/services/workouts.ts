/** Workout (ficha) domain logic. Exercises live in a shared library referenced by id. */
import { createId } from '@/lib/id'
import type { Exercise, Workout, WorkoutExercise } from '@/types'

export interface WorkoutExerciseInput {
  /** Existing row id, when editing. */
  id?: string
  name: string
  muscleGroup?: string
  sets: number
  reps: number | string
  weightKg?: number
  restSeconds: number
  notes?: string
}

export interface WorkoutInput {
  name: string
  description?: string
  muscleGroup?: string
  exercises: WorkoutExerciseInput[]
  /** Explicit cover; null/undefined = automatic. */
  coverId?: string | null
}

const normalize = (s: string) => s.trim().toLocaleLowerCase('pt-BR')

export function findExerciseByName(exercises: Exercise[], name: string): Exercise | undefined {
  const n = normalize(name)
  return exercises.find((e) => normalize(e.name) === n)
}

/** Resolves exercise names against the library, creating entries for new names. */
function resolveExercises(library: Exercise[], rows: WorkoutExerciseInput[], nowIso: string) {
  const nextLibrary = [...library]
  const resolved: WorkoutExercise[] = rows.map((row, index) => {
    let ex = findExerciseByName(nextLibrary, row.name)
    if (!ex) {
      ex = { id: createId('ex'), name: row.name.trim(), muscleGroup: row.muscleGroup || undefined, createdAt: nowIso }
      nextLibrary.push(ex)
    } else if (row.muscleGroup && !ex.muscleGroup) {
      const updated = { ...ex, muscleGroup: row.muscleGroup }
      nextLibrary[nextLibrary.indexOf(ex)] = updated
      ex = updated
    }
    const reps = typeof row.reps === 'string' && /^\d+$/.test(row.reps.trim()) ? Number(row.reps) : row.reps
    return {
      id: row.id ?? createId('wex'),
      exerciseId: ex.id,
      order: index,
      plannedSets: row.sets,
      plannedReps: typeof reps === 'string' ? reps.trim() : reps,
      plannedWeight: row.weightKg,
      restSeconds: row.restSeconds,
      notes: row.notes?.trim() || undefined,
    }
  })
  return { exercises: resolved, library: nextLibrary }
}

export function saveWorkout(
  state: { workouts: Workout[]; exercises: Exercise[] },
  input: WorkoutInput,
  id?: string,
  now = new Date(),
): { workouts: Workout[]; exercises: Exercise[]; workout: Workout } {
  const nowIso = now.toISOString()
  const { exercises, library } = resolveExercises(state.exercises, input.exercises, nowIso)
  const existing = id ? state.workouts.find((w) => w.id === id) : undefined
  const workout: Workout = {
    id: existing?.id ?? createId('wk'),
    demo: existing?.demo,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
    muscleGroup: input.muscleGroup || undefined,
    exercises,
    coverId: input.coverId === undefined ? existing?.coverId : input.coverId ?? undefined,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
    archivedAt: existing?.archivedAt,
  }
  const workouts = existing ? state.workouts.map((w) => (w.id === id ? workout : w)) : [...state.workouts, workout]
  return { workouts, exercises: library, workout }
}

export function duplicateWorkout(workouts: Workout[], id: string, now = new Date()) {
  const source = workouts.find((w) => w.id === id)
  if (!source) throw new Error('Treino não encontrado.')
  const nowIso = now.toISOString()
  const copy: Workout = {
    ...source,
    id: createId('wk'),
    demo: undefined,
    name: `${source.name} (cópia)`,
    exercises: source.exercises.map((e) => ({ ...e, id: createId('wex') })),
    createdAt: nowIso,
    updatedAt: nowIso,
    archivedAt: undefined,
  }
  return { workouts: [...workouts, copy], workout: copy }
}

export function setArchived(workouts: Workout[], id: string, archived: boolean, now = new Date()) {
  const nowIso = now.toISOString()
  return workouts.map((w) => (w.id === id ? { ...w, archivedAt: archived ? nowIso : undefined, updatedAt: nowIso } : w))
}

/** Hard delete of the plan. Sessions keep their own snapshot (workoutName, logs) and remain in history. */
export function deleteWorkout(workouts: Workout[], id: string) {
  return workouts.filter((w) => w.id !== id)
}

export function workoutStats(workout: Workout) {
  const totalSets = workout.exercises.reduce((sum, e) => sum + e.plannedSets, 0)
  // Rough estimate: ~45s per set of work + planned rest.
  const estSeconds = workout.exercises.reduce((sum, e) => sum + e.plannedSets * (45 + e.restSeconds), 0)
  return { exercises: workout.exercises.length, totalSets, estMinutes: Math.max(5, Math.round(estSeconds / 60)) }
}

export function exerciseName(library: Exercise[], id: string): string {
  return library.find((e) => e.id === id)?.name ?? 'Exercício'
}
