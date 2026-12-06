import { describe, expect, it } from 'vitest'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import {
  activeSeconds,
  assertCanFinish,
  completeSet,
  guidedProgress,
  makeGuided,
  pauseSession,
  resumeSession,
  selectExercise,
  startGuidedSession,
  startWork,
  timerRemaining,
  undoLastSet,
} from '../guidedSession'
import { addProgram } from '../readyPrograms'
import { finishSession, startSession } from '../sessions'
import type { WorkoutSession } from '@/types'

const t0 = new Date(2026, 11, 6, 10, 0, 0)
const at = (s: number) => new Date(t0.getTime() + s * 1000)
const program = PROGRAM_BY_ID['cal-core-abs'] // plank 3×20s, crunch 3×12, bicycle 2×10/side, knee raise 3×10, side plank 2×15s

function completeAll(s: WorkoutSession, from = 1): WorkoutSession {
  let x = s
  let t = from
  for (const log of x.exerciseLogs) for (const set of log.sets) if (!set.completed) x = completeSet(x, log.id, at(t++))
  return x
}

describe('guided session', () => {
  it('starts from the catalog program with the planned sets, timed sets and reps per side', () => {
    const s = startGuidedSession(program, t0)
    expect(s.guided).toEqual({ templateId: 'cal-core-abs', currentLogIndex: 0 })
    expect(s.workoutId).toBeUndefined()
    expect(s.exerciseLogs.map((l) => l.sets.length)).toEqual([3, 3, 2, 3, 2])
    expect(s.exerciseLogs[0]).toMatchObject({ exerciseName: 'Prancha abdominal', durationSeconds: 20, catalogExerciseId: 'cal-plank' })
    expect(s.exerciseLogs[2]).toMatchObject({ repsPerSide: true, plannedReps: '10 por lado' })
  })

  it('never completes more sets than planned', () => {
    let s = startGuidedSession(program, t0)
    const plank = s.exerciseLogs[0]
    for (let i = 0; i < 3; i++) s = completeSet(s, plank.id, at(i + 1))
    expect(s.exerciseLogs[0].sets.every((x) => x.completed)).toBe(true)
    expect(() => completeSet(s, plank.id, at(9))).toThrow(/Todas as 3 séries/)
    expect(s.exerciseLogs[0].sets).toHaveLength(3)
  })

  it('starts the rest after a set and moves to the next exercise when one is done', () => {
    let s = startGuidedSession(program, t0)
    const plank = s.exerciseLogs[0]
    s = completeSet(s, plank.id, at(10))
    expect(s.rest).toMatchObject({ endsAt: at(10).getTime() + 45_000, total: 45 })
    expect(s.guided!.currentLogIndex).toBe(0)
    s = completeSet(completeSet(s, plank.id, at(20)), plank.id, at(30))
    expect(s.guided!.currentLogIndex).toBe(1)
  })

  it('is only completed when every planned set is done; no rest after the last set', () => {
    const s = startGuidedSession(program, t0)
    const partial = completeSet(s, s.exerciseLogs[0].id, at(1))
    expect(() => assertCanFinish(partial)).toThrow(/Faltam 12 série/)
    const all = completeAll(s)
    expect(guidedProgress(all)).toEqual({ done: 13, total: 13, allDone: true })
    expect(all.rest).toBeUndefined()
    expect(() => assertCanFinish(all)).not.toThrow()
    const finished = finishSession(all, at(600))
    expect(finished.status).toBe('completed')
    expect(() => assertCanFinish(finished)).toThrow(/já foi concluído/) // no double completion
  })

  it('undo reopens the last set of an exercise', () => {
    let s = startGuidedSession(program, t0)
    const log = s.exerciseLogs[1]
    s = completeSet(s, log.id, at(1))
    s = undoLastSet(s, log.id)
    expect(s.exerciseLogs[1].sets.every((x) => !x.completed)).toBe(true)
    expect(s.guided!.currentLogIndex).toBe(1)
    expect(() => undoLastSet(s, log.id)).toThrow()
  })

  it('timed sets: countdown can start only for timed exercises with sets left', () => {
    let s = startGuidedSession(program, t0)
    s = startWork(s, s.exerciseLogs[0].id, at(0))
    expect(timerRemaining(s.work, at(5).getTime())).toBe(15)
    expect(() => startWork(s, s.exerciseLogs[1].id, at(1))).toThrow(/repetições/)
    s = completeSet(s, s.exerciseLogs[0].id, at(20))
    expect(s.work).toBeUndefined()
  })

  it('pause freezes the clock, the rest and the timed set; resume continues where it stopped', () => {
    let s = startGuidedSession(program, t0)
    s = completeSet(s, s.exerciseLogs[0].id, at(60)) // rest 45 s until 105
    s = pauseSession(s, at(70))
    expect(s.rest).toMatchObject({ endsAt: null, pausedRemaining: 35_000 })
    expect(() => completeSet(s, s.exerciseLogs[0].id, at(80))).toThrow(/pausado/)
    expect(activeSeconds(s, at(400))).toBe(70)
    s = resumeSession(s, at(400))
    expect(s.pausedSeconds).toBe(330)
    expect(s.rest).toMatchObject({ endsAt: at(435).getTime(), pausedRemaining: null })
    expect(activeSeconds(s, at(430))).toBe(100)
    const done = finishSession(completeAll(s, 500), at(700))
    expect(done.durationSeconds).toBe(700 - 330)
  })

  it('finishing while paused does not count the paused time', () => {
    const s = pauseSession(completeAll(startGuidedSession(program, t0)), at(100))
    expect(finishSession(s, at(1000)).durationSeconds).toBe(100)
  })

  it('selecting an exercise stays inside the list', () => {
    const s = startGuidedSession(program, t0)
    expect(selectExercise(s, 99).guided!.currentLogIndex).toBe(4)
    expect(selectExercise(s, -3).guided!.currentLogIndex).toBe(0)
  })

  it('a session started from the user copy of the program is guided too', () => {
    const res = addProgram({ workouts: [], exercises: [], schedule: [], programs: [] }, PROGRAM_BY_ID['cal-full-body-beginner'], {}, t0)
    const w = res.workouts[0]
    const s = makeGuided(startSession(w, res.exercises, [], t0), w, PROGRAM_BY_ID['cal-full-body-beginner'])
    expect(s.guided?.templateId).toBe('cal-full-body-beginner')
    expect(s.exerciseLogs.find((l) => l.exerciseName === 'Prancha abdominal')).toMatchObject({ durationSeconds: 20, catalogExerciseId: 'cal-plank' })
    expect(s.exerciseLogs.find((l) => l.exerciseName === 'Afundo alternado')).toMatchObject({ repsPerSide: true })
    // a gym copy stays a normal session
    const gym = addProgram({ workouts: [], exercises: [], schedule: [], programs: [] }, PROGRAM_BY_ID.gym_hypertrophy_abc, {}, t0)
    const g = makeGuided(startSession(gym.workouts[0], gym.exercises, [], t0), gym.workouts[0], PROGRAM_BY_ID.gym_hypertrophy_abc)
    expect(g.guided).toBeUndefined()
  })
})
