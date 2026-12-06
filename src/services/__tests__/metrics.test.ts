import { describe, expect, it } from 'vitest'
import { activeStreak, exerciseLoadHistory, goalProgress, sessionVolume, sessionsInRange, weeklyFrequency, periodSummary } from '../metrics'
import { createScheduleItem } from '../schedule'
import type { Goal, WorkoutSession } from '@/types'

const mk = (iso: string, status: WorkoutSession['status'] = 'completed', weight = 50): WorkoutSession => ({
  id: iso + status,
  workoutName: 'A',
  startedAt: iso,
  finishedAt: status === 'in_progress' ? undefined : iso,
  durationSeconds: 3600,
  status,
  exerciseLogs: [
    {
      id: 'l',
      exerciseId: 'ex1',
      exerciseName: 'Supino',
      restSeconds: 60,
      sets: [
        { id: 's1', setNumber: 1, repsCompleted: 10, weightKg: weight, completed: true },
        { id: 's2', setNumber: 2, repsCompleted: 8, weightKg: weight, completed: true },
        { id: 's3', setNumber: 3, repsCompleted: 8, weightKg: weight, completed: false },
      ],
    },
  ],
})

const now = new Date(2026, 10, 18, 20, 0) // Wed

describe('metrics', () => {
  it('volume counts only completed sets', () => {
    expect(sessionVolume(mk('2026-11-18T10:00:00'))).toBe(50 * 10 + 50 * 8)
  })

  it('frequency uses finished sessions only', () => {
    const sessions = [mk(new Date(2026, 10, 16, 18).toISOString()), mk(new Date(2026, 10, 17, 18).toISOString(), 'in_progress'), mk(new Date(2026, 10, 9, 18).toISOString())]
    const weeks = weeklyFrequency(sessions, 2, 1, now)
    expect(weeks.map((w) => w.count)).toEqual([1, 1])
    expect(sessionsInRange(sessions, new Date(2026, 10, 16), now)).toHaveLength(1)
  })

  it('streak counts training days and planned rest days', () => {
    const rest = createScheduleItem([], { title: 'Descanso', type: 'rest', dateKey: '2026-11-17', startTime: '00:00', recurrence: 'none', reminderMinutes: null })
    const sessions = [mk(new Date(2026, 10, 16, 18).toISOString()), mk(new Date(2026, 10, 18, 9).toISOString())]
    expect(activeStreak(sessions, rest, now)).toBe(3)
    expect(activeStreak(sessions, [], now)).toBe(1)
    expect(activeStreak([], rest, now)).toBe(0)
  })

  it('goal progress clamps visually but keeps the real ratio', () => {
    const goal: Goal = { id: 'g', title: 'x', metric: 'custom', target: 50, current: 60, status: 'active', createdAt: now.toISOString() }
    const p = goalProgress(goal, [], 1, now)
    expect(p.pct).toBe(100)
    expect(p.ratio).toBeCloseTo(1.2)
    expect(p.reached).toBe(true)
  })

  it('weekly goal counts sessions of the current week', () => {
    const goal: Goal = { id: 'g', title: 'x', metric: 'workouts_per_week', target: 3, current: 0, status: 'active', createdAt: now.toISOString() }
    const sessions = [mk(new Date(2026, 10, 16, 18).toISOString()), mk(new Date(2026, 10, 12, 18).toISOString())]
    expect(goalProgress(goal, sessions, 1, now).current).toBe(1)
  })

  it('load history returns max completed weight per session in order', () => {
    const sessions = [mk('2026-11-10T18:00:00', 'completed', 40), mk('2026-11-17T18:00:00', 'completed', 45)]
    expect(exerciseLoadHistory(sessions, 'ex1').map((p) => p.maxWeightKg)).toEqual([40, 45])
  })

  it('period summary aggregates duration and volume', () => {
    const s = periodSummary([mk('2026-11-17T18:00:00')], [], [], new Date(2026, 10, 1), now)
    expect(s.count).toBe(1)
    expect(s.totalSeconds).toBe(3600)
    expect(s.volume).toBe(900)
  })
})
