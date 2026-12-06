/**
 * Guided session ("Calistenia em casa"): one exercise at a time, sets locked to the plan,
 * rest and timed-set countdowns persisted with the session, pause/resume, and completion only
 * when every planned set is done. Pure functions — the store applies them inside `patchSession`.
 */
import { createId } from '@/lib/id'
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import type { ProgramExercise, TrainingProgramTemplate } from '@/catalog/types'
import type { ExerciseLog, SetLog, TimerState, Workout, WorkoutSession } from '@/types'

export class GuidedSessionError extends Error {}

const planNumber = (reps: string | undefined) => {
  const n = parseInt(String(reps ?? ''), 10)
  return Number.isFinite(n) ? n : undefined
}

function logFromPrescription(pe: ProgramExercise): ExerciseLog {
  const ex = EXERCISE_BY_ID[pe.exerciseId]
  if (!ex) throw new GuidedSessionError(`Exercício desconhecido no catálogo: ${pe.exerciseId}`)
  const reps = planNumber(pe.reps)
  const sets: SetLog[] = Array.from({ length: pe.sets }, (_, i) => ({
    id: createId('set'),
    setNumber: i + 1,
    ...(reps !== undefined ? { repsCompleted: reps } : {}),
    completed: false,
  }))
  return {
    id: createId('log'),
    exerciseId: pe.exerciseId,
    catalogExerciseId: pe.exerciseId,
    exerciseName: ex.name,
    plannedReps: pe.durationSeconds ? `${pe.durationSeconds} s` : `${pe.reps ?? '—'}${pe.repsPerSide ? ' por lado' : ''}`,
    restSeconds: pe.restSeconds,
    ...(pe.durationSeconds ? { durationSeconds: pe.durationSeconds } : {}),
    ...(pe.repsPerSide ? { repsPerSide: true } : {}),
    sets,
  }
}

/** New guided session straight from a catalog program (no copy needed). */
export function startGuidedSession(template: TrainingProgramTemplate, now = new Date()): WorkoutSession {
  if (template.sessionMode !== 'guided') throw new GuidedSessionError('Este programa não tem sessão guiada.')
  const day = template.days[0]
  return {
    id: createId('ses'),
    workoutName: template.name,
    startedAt: now.toISOString(),
    status: 'in_progress',
    exerciseLogs: day.exercises.map(logFromPrescription),
    guided: { templateId: template.id, currentLogIndex: 0 },
  }
}

/**
 * A session started from the user's copy of a guided program becomes guided too. Exercises are matched
 * to the catalog by name (the copy may have been edited: unmatched exercises still work, without instructions).
 */
export function makeGuided(session: WorkoutSession, workout: Workout, template: TrainingProgramTemplate | undefined): WorkoutSession {
  if (!template || template.sessionMode !== 'guided' || workout.source?.templateId !== template.id) return session
  const byName = new Map(template.days[0].exercises.map((pe) => [EXERCISE_BY_ID[pe.exerciseId]?.name, pe]))
  return {
    ...session,
    guided: { templateId: template.id, currentLogIndex: 0 },
    exerciseLogs: session.exerciseLogs.map((log) => {
      const pe = byName.get(log.exerciseName)
      if (!pe) return log
      return {
        ...log,
        catalogExerciseId: pe.exerciseId,
        ...(pe.durationSeconds ? { durationSeconds: pe.durationSeconds } : {}),
        ...(pe.repsPerSide ? { repsPerSide: true } : {}),
        sets: log.sets.map((s) => ({ ...s, weightKg: undefined })),
      }
    }),
  }
}

// ---------- Progress ----------
export function guidedProgress(session: WorkoutSession) {
  const total = session.exerciseLogs.reduce((n, l) => n + l.sets.length, 0)
  const done = session.exerciseLogs.reduce((n, l) => n + l.sets.filter((s) => s.completed).length, 0)
  return { done, total, allDone: total > 0 && done === total }
}

export const logDone = (log: ExerciseLog) => log.sets.length > 0 && log.sets.every((s) => s.completed)
export const nextSetNumber = (log: ExerciseLog) => log.sets.find((s) => !s.completed)?.setNumber

/** Seconds of actual training: wall time minus paused time. */
export function activeSeconds(session: WorkoutSession, now = new Date()): number {
  const end = session.finishedAt ? new Date(session.finishedAt).getTime() : now.getTime()
  const pausedNow = session.pausedAt ? end - new Date(session.pausedAt).getTime() : 0
  const ms = end - new Date(session.startedAt).getTime() - (session.pausedSeconds ?? 0) * 1000 - Math.max(0, pausedNow)
  return Math.max(0, Math.round(ms / 1000))
}

/** Seconds left on a timer at `now`. */
export function timerRemaining(t: TimerState | undefined, now = Date.now()): number {
  if (!t) return 0
  const ms = t.endsAt ? Math.max(0, t.endsAt - now) : t.pausedRemaining ?? 0
  return Math.ceil(ms / 1000)
}

// ---------- Transitions ----------
function assertActive(session: WorkoutSession) {
  if (session.status !== 'in_progress') throw new GuidedSessionError('Esta sessão já foi encerrada.')
  if (!session.guided) throw new GuidedSessionError('Esta sessão não é guiada.')
  if (session.pausedAt) throw new GuidedSessionError('O treino está pausado. Retome para continuar.')
}

function findLog(session: WorkoutSession, logId: string) {
  const index = session.exerciseLogs.findIndex((l) => l.id === logId)
  if (index < 0) throw new GuidedSessionError('Exercício não encontrado nesta sessão.')
  return { log: session.exerciseLogs[index], index }
}

/** First exercise with sets left, looking forward from `from` and then from the start. */
function nextOpenIndex(logs: ExerciseLog[], from: number): number {
  for (let i = from; i < logs.length; i++) if (!logDone(logs[i])) return i
  for (let i = 0; i < from; i++) if (!logDone(logs[i])) return i
  return Math.min(from, logs.length - 1)
}

/**
 * Completes the next planned set of an exercise. Never creates extra sets: once all planned sets of
 * the exercise are done it throws. Starts the rest countdown (unless the whole workout is done) and
 * moves on to the next exercise when this one is finished.
 */
export function completeSet(session: WorkoutSession, logId: string, now = new Date()): WorkoutSession {
  assertActive(session)
  const { log, index } = findLog(session, logId)
  const next = log.sets.find((s) => !s.completed)
  if (!next) throw new GuidedSessionError(`Todas as ${log.sets.length} séries de ${log.exerciseName} já foram concluídas.`)
  const logs = session.exerciseLogs.map((l) =>
    l.id !== logId ? l : { ...l, sets: l.sets.map((s) => (s.id === next.id ? { ...s, completed: true, completedAt: now.toISOString() } : s)) },
  )
  const updated: WorkoutSession = { ...session, exerciseLogs: logs, work: undefined }
  const { allDone } = guidedProgress(updated)
  const finishedThis = logDone(logs[index])
  const current = finishedThis ? nextOpenIndex(logs, index + 1) : index
  return {
    ...updated,
    guided: { ...session.guided!, currentLogIndex: current },
    rest:
      allDone || log.restSeconds <= 0
        ? undefined
        : { endsAt: now.getTime() + log.restSeconds * 1000, pausedRemaining: null, total: log.restSeconds, label: log.exerciseName },
  }
}

/** Undo the last completed set of an exercise (tapped by mistake). */
export function undoLastSet(session: WorkoutSession, logId: string): WorkoutSession {
  assertActive(session)
  const { log, index } = findLog(session, logId)
  const last = [...log.sets].reverse().find((s) => s.completed)
  if (!last) throw new GuidedSessionError('Nenhuma série concluída para desfazer neste exercício.')
  return {
    ...session,
    exerciseLogs: session.exerciseLogs.map((l) =>
      l.id !== logId ? l : { ...l, sets: l.sets.map((s) => (s.id === last.id ? { ...s, completed: false, completedAt: undefined } : s)) },
    ),
    guided: { ...session.guided!, currentLogIndex: index },
    rest: undefined,
    work: undefined,
  }
}

export function selectExercise(session: WorkoutSession, index: number): WorkoutSession {
  if (!session.guided) return session
  const i = Math.max(0, Math.min(index, session.exerciseLogs.length - 1))
  return { ...session, guided: { ...session.guided, currentLogIndex: i }, work: session.work?.logId === session.exerciseLogs[i].id ? session.work : undefined }
}

/** Starts the countdown of a timed set. The set is completed when it reaches zero (or by hand). */
export function startWork(session: WorkoutSession, logId: string, now = new Date()): WorkoutSession {
  assertActive(session)
  const { log } = findLog(session, logId)
  if (!log.durationSeconds) throw new GuidedSessionError('Este exercício é por repetições, não por tempo.')
  if (logDone(log)) throw new GuidedSessionError(`Todas as séries de ${log.exerciseName} já foram concluídas.`)
  return {
    ...session,
    rest: undefined,
    work: { endsAt: now.getTime() + log.durationSeconds * 1000, pausedRemaining: null, total: log.durationSeconds, label: log.exerciseName, logId },
  }
}

export const cancelWork = (session: WorkoutSession): WorkoutSession => ({ ...session, work: undefined })
export const setRest = (session: WorkoutSession, rest: TimerState | null): WorkoutSession => ({ ...session, rest: rest ?? undefined })

const freeze = (t: TimerState | undefined, now: number): TimerState | undefined =>
  t && t.endsAt ? { ...t, endsAt: null, pausedRemaining: Math.max(0, t.endsAt - now) } : t
const thaw = (t: TimerState | undefined, now: number): TimerState | undefined =>
  t && !t.endsAt ? { ...t, endsAt: now + (t.pausedRemaining ?? 0), pausedRemaining: null } : t

/** Pauses the whole workout: the clock, the rest and the timed set stop. */
export function pauseSession(session: WorkoutSession, now = new Date()): WorkoutSession {
  if (session.status !== 'in_progress') throw new GuidedSessionError('Esta sessão já foi encerrada.')
  if (session.pausedAt) return session
  const t = now.getTime()
  return { ...session, pausedAt: now.toISOString(), rest: freeze(session.rest, t), work: freeze(session.work, t) }
}

export function resumeSession(session: WorkoutSession, now = new Date()): WorkoutSession {
  if (!session.pausedAt) return session
  const t = now.getTime()
  const paused = Math.max(0, Math.round((t - new Date(session.pausedAt).getTime()) / 1000))
  return {
    ...session,
    pausedAt: undefined,
    pausedSeconds: (session.pausedSeconds ?? 0) + paused,
    rest: thaw(session.rest, t),
    work: thaw(session.work, t),
  }
}

/** Throws unless the guided workout can be marked as completed. */
export function assertCanFinish(session: WorkoutSession) {
  if (session.status !== 'in_progress') throw new GuidedSessionError('Este treino já foi concluído.')
  if (!session.guided) return
  const { done, total } = guidedProgress(session)
  if (done < total) throw new GuidedSessionError(`Faltam ${total - done} série(s). O treino só é concluído quando todas as séries previstas forem feitas.`)
}
