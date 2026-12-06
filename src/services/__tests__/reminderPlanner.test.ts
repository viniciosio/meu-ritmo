import { describe, expect, it } from 'vitest'
import { planReminders, reminderId, MAX_PLANNED } from '../reminderPlanner'
import { createScheduleItem } from '../schedule'
import { createTask } from '../tasks'
import { createDefaultUser } from '@/store/FytroStore'
import type { WorkoutSession } from '@/types'

const now = new Date(2026, 10, 16, 8, 0) // Monday 08:00
const user = () => {
  const u = createDefaultUser(now)
  u.preferences.notificationsEnabled = true
  return u
}
const schedule = createScheduleItem([], {
  title: 'Treino A',
  type: 'workout',
  dateKey: '2026-11-16',
  startTime: '18:30',
  endTime: '19:30',
  workoutId: 'w1',
  recurrence: 'weekly',
  reminderMinutes: 30,
})

describe('reminder planner', () => {
  it('returns nothing when reminders are disabled', () => {
    const u = user()
    u.preferences.notificationsEnabled = false
    expect(planReminders({ user: u, schedule, tasks: [], sessions: [] }, now)).toEqual([])
  })

  it('plans workout reminders before start and a missed-workout check in the evening', () => {
    const plans = planReminders({ user: user(), schedule, tasks: [], sessions: [] }, now)
    const workout = plans.find((p) => p.key.startsWith('sch:'))!
    expect(workout.at.getHours()).toBe(18)
    expect(workout.at.getMinutes()).toBe(0)
    expect(workout.title).toContain('em 30 min')
    const missed = plans.find((p) => p.key === 'missed:2026-11-16')!
    expect(missed.at.getHours()).toBe(20)
    // next week's occurrence is outside the 7-day horizon boundary? (23rd 18:00 > 23rd 08:00) → excluded
    expect(plans.some((p) => p.key.endsWith('2026-11-23'))).toBe(false)
  })

  it('drops the missed-workout check once the day has a finished session', () => {
    const s: WorkoutSession = {
      id: 's',
      workoutName: 'Treino A',
      startedAt: new Date(2026, 10, 16, 7, 0).toISOString(),
      finishedAt: new Date(2026, 10, 16, 7, 50).toISOString(),
      status: 'completed',
      exerciseLogs: [],
    }
    const plans = planReminders({ user: user(), schedule, tasks: [], sessions: [s] }, now)
    expect(plans.some((p) => p.key === 'missed:2026-11-16')).toBe(false)
  })

  it('plans timed pending tasks only, respecting the preference', () => {
    let { tasks } = createTask([], { title: 'Alongar', dateKey: '2026-11-16', time: '12:00', priority: 'low', recurrence: 'none' }, now)
    tasks = createTask(tasks, { title: 'Sem hora', dateKey: '2026-11-16', priority: 'low', recurrence: 'none' }, now).tasks
    const plans = planReminders({ user: user(), schedule: [], tasks, sessions: [] }, now)
    expect(plans.map((p) => p.title)).toEqual(['Alongar'])
    const u = user()
    u.preferences.taskReminders = false
    expect(planReminders({ user: u, schedule: [], tasks, sessions: [] }, now)).toHaveLength(0)
  })

  it('never plans past reminders and caps the total', () => {
    const plans = planReminders({ user: user(), schedule, tasks: [], sessions: [] }, new Date(2026, 10, 16, 21, 0))
    expect(plans.every((p) => p.at > new Date(2026, 10, 16, 21, 0))).toBe(true)
    let { tasks } = createTask([], { title: 'x', dateKey: '2026-11-16', time: '09:00', priority: 'low', recurrence: 'daily' }, now)
    for (let i = 0; i < 80; i++) tasks = createTask(tasks, { title: `t${i}`, dateKey: '2026-11-17', time: '10:00', priority: 'low', recurrence: 'none' }, now).tasks
    expect(planReminders({ user: user(), schedule, tasks, sessions: [] }, now).length).toBeLessThanOrEqual(MAX_PLANNED)
  })

  it('derives stable positive 31-bit ids', () => {
    expect(reminderId('sch:a:2026-11-16')).toBe(reminderId('sch:a:2026-11-16'))
    expect(reminderId('a')).toBeGreaterThan(0)
    expect(reminderId('a')).toBeLessThan(2 ** 31)
  })
})
