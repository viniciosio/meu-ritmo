import { describe, expect, it } from 'vitest'
import { abandonSession, addSet, finishSession, sessionProgress, startSession, updateSet } from '../sessions'
import type { Exercise, Workout } from '@/types'

const library: Exercise[] = [{ id: 'e1', name: 'Supino', muscleGroup: 'Peito', createdAt: '2026-01-01T00:00:00Z' }]
const workout: Workout = {
  id: 'w1',
  name: 'Treino A',
  exercises: [{ id: 'we1', exerciseId: 'e1', order: 0, plannedSets: 3, plannedReps: 10, plannedWeight: 40, restSeconds: 90 }],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

describe('sessions', () => {
  it('starts from the plan, tracks execution and computes duration on finish', () => {
    const start = new Date(2026, 10, 18, 18, 0)
    let s = startSession(workout, library, [], start)
    expect(s.status).toBe('in_progress')
    expect(s.exerciseLogs[0].sets).toHaveLength(3)
    expect(s.exerciseLogs[0].sets[0]).toMatchObject({ repsCompleted: 10, weightKg: 40, completed: false })
    const log = s.exerciseLogs[0]
    s = updateSet(s, log.id, log.sets[0].id, { completed: true, weightKg: 42.5 })
    s = addSet(s, log.id)
    expect(sessionProgress(s)).toMatchObject({ done: 1, total: 4 })
    const done = finishSession(s, new Date(start.getTime() + 55 * 60_000))
    expect(done.status).toBe('completed')
    expect(done.durationSeconds).toBe(55 * 60)
    expect(done.exerciseLogs[0].plannedWeightKg).toBe(40)
    expect(done.exerciseLogs[0].sets[0].weightKg).toBe(42.5)
  })

  it('prefills weight from the last completed session when the plan has none', () => {
    const w = { ...workout, exercises: [{ ...workout.exercises[0], plannedWeight: undefined }] }
    let prev = startSession(w, library, [])
    prev = updateSet(prev, prev.exerciseLogs[0].id, prev.exerciseLogs[0].sets[0].id, { completed: true, weightKg: 37.5 })
    prev = finishSession(prev)
    const next = startSession(w, library, [prev])
    expect(next.exerciseLogs[0].sets[0].weightKg).toBe(37.5)
  })

  it('abandon marks the session as abandoned', () => {
    expect(abandonSession(startSession(workout, library, [])).status).toBe('abandoned')
  })
})
