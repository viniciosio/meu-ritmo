/** Derived metrics. Everything is computed from real records — completed sessions and tasks only. */
import {
  addDays,
  diffInDays,
  formatMonthShort,
  formatShortDate,
  startOfDay,
  startOfMonth,
  startOfWeek,
  toDateKey,
} from '@/lib/date'
import type { Goal, ScheduleItem, Task, WeekStart, WorkoutSession } from '@/types'
import { expandSchedule } from './schedule'
import { visibleTasks } from './tasks'

export const completedSessions = (sessions: WorkoutSession[]) =>
  sessions.filter((s) => s.status === 'completed' && s.finishedAt)

const sessionDate = (s: WorkoutSession) => new Date(s.finishedAt ?? s.startedAt)

export function sessionsInRange(sessions: WorkoutSession[], from: Date, to: Date) {
  return completedSessions(sessions).filter((s) => {
    const d = sessionDate(s)
    return d >= from && d <= to
  })
}

/** Σ weight × reps of completed sets (kg). */
export function sessionVolume(session: WorkoutSession): number {
  let total = 0
  for (const log of session.exerciseLogs)
    for (const set of log.sets)
      if (set.completed && set.weightKg && set.repsCompleted) total += set.weightKg * set.repsCompleted
  return total
}

export function completedSetCount(session: WorkoutSession): number {
  return session.exerciseLogs.reduce((n, l) => n + l.sets.filter((s) => s.completed).length, 0)
}

export interface FrequencyBucket {
  key: string
  label: string
  start: Date
  count: number
  minutes: number
}

export function weeklyFrequency(
  sessions: WorkoutSession[],
  weeks: number,
  weekStartsOn: WeekStart,
  now = new Date(),
): FrequencyBucket[] {
  const current = startOfWeek(now, weekStartsOn)
  const buckets: FrequencyBucket[] = Array.from({ length: weeks }, (_, i) => {
    const start = addDays(current, -7 * (weeks - 1 - i))
    return { key: toDateKey(start), label: formatShortDate(start), start, count: 0, minutes: 0 }
  })
  for (const s of completedSessions(sessions)) {
    const key = toDateKey(startOfWeek(sessionDate(s), weekStartsOn))
    const b = buckets.find((x) => x.key === key)
    if (b) {
      b.count++
      b.minutes += Math.round((s.durationSeconds ?? 0) / 60)
    }
  }
  return buckets
}

export function monthlyFrequency(sessions: WorkoutSession[], months: number, now = new Date()): FrequencyBucket[] {
  const current = startOfMonth(now)
  const buckets: FrequencyBucket[] = Array.from({ length: months }, (_, i) => {
    const start = new Date(current.getFullYear(), current.getMonth() - (months - 1 - i), 1)
    return { key: toDateKey(start), label: formatMonthShort(start), start, count: 0, minutes: 0 }
  })
  for (const s of completedSessions(sessions)) {
    const key = toDateKey(startOfMonth(sessionDate(s)))
    const b = buckets.find((x) => x.key === key)
    if (b) {
      b.count++
      b.minutes += Math.round((s.durationSeconds ?? 0) / 60)
    }
  }
  return buckets
}

/** Days with at least one completed session, in a range (inclusive). */
export function activeDayKeys(sessions: WorkoutSession[]): Set<string> {
  return new Set(completedSessions(sessions).map((s) => toDateKey(sessionDate(s))))
}

/**
 * Consecutive days (ending today, or yesterday if today has no activity yet) where the user trained
 * or had a planned rest day. Rest is a valid choice, not a failure — but rest-only days don't start a streak.
 */
export function activeStreak(sessions: WorkoutSession[], schedule: ScheduleItem[], now = new Date()): number {
  const active = activeDayKeys(sessions)
  if (active.size === 0) return 0
  const lookback = 366
  const fromKey = toDateKey(addDays(now, -lookback))
  const restDays = new Set(
    expandSchedule(schedule.filter((i) => i.type === 'rest'), fromKey, toDateKey(now)).map((o) => o.dateKey),
  )
  let day = startOfDay(now)
  if (!active.has(toDateKey(day)) && !restDays.has(toDateKey(day))) day = addDays(day, -1)
  let streak = 0
  let sawWorkout = false
  for (let i = 0; i < lookback; i++) {
    const key = toDateKey(day)
    if (active.has(key)) {
      streak++
      sawWorkout = true
    } else if (restDays.has(key)) {
      streak++
    } else break
    day = addDays(day, -1)
  }
  return sawWorkout ? streak : 0
}

export interface LoadPoint {
  date: string
  label: string
  maxWeightKg: number
  volumeKg: number
  sessionId: string
}

const exerciseKey = (id: string | undefined, name: string) => id ?? `name:${name.toLocaleLowerCase('pt-BR')}`

/** Exercises present in completed sessions (for the load-evolution selector). */
export function loggedExercises(sessions: WorkoutSession[]) {
  const map = new Map<string, { key: string; name: string; count: number }>()
  for (const s of completedSessions(sessions))
    for (const l of s.exerciseLogs) {
      if (!l.sets.some((x) => x.completed && x.weightKg)) continue
      const key = exerciseKey(l.exerciseId, l.exerciseName)
      const entry = map.get(key) ?? { key, name: l.exerciseName, count: 0 }
      entry.count++
      map.set(key, entry)
    }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function exerciseLoadHistory(sessions: WorkoutSession[], key: string, from?: Date, to?: Date): LoadPoint[] {
  const points: LoadPoint[] = []
  for (const s of completedSessions(sessions)) {
    const d = sessionDate(s)
    if ((from && d < from) || (to && d > to)) continue
    const log = s.exerciseLogs.find((l) => exerciseKey(l.exerciseId, l.exerciseName) === key)
    if (!log) continue
    const sets = log.sets.filter((x) => x.completed && x.weightKg)
    if (!sets.length) continue
    points.push({
      date: d.toISOString(),
      label: formatShortDate(d),
      maxWeightKg: Math.max(...sets.map((x) => x.weightKg ?? 0)),
      volumeKg: sets.reduce((v, x) => v + (x.weightKg ?? 0) * (x.repsCompleted ?? 0), 0),
      sessionId: s.id,
    })
  }
  return points.sort((a, b) => a.date.localeCompare(b.date))
}

export function taskProgress(tasks: Task[], from: Date, to: Date) {
  const inRange = visibleTasks(tasks).filter((t) => {
    const d = new Date(t.scheduledAt)
    return d >= from && d <= to
  })
  const done = inRange.filter((t) => t.status === 'completed').length
  return { done, total: inRange.length, pending: inRange.length - done }
}

export interface GoalProgress {
  current: number
  target: number
  /** Real ratio (can exceed 1). */
  ratio: number
  /** Visual percentage clamped to 0–100. */
  pct: number
  reached: boolean
  daysLeft?: number
  overdue: boolean
}

export function goalCurrentValue(goal: Goal, sessions: WorkoutSession[], weekStartsOn: WeekStart, now = new Date()) {
  switch (goal.metric) {
    case 'workouts_per_week': {
      const from = startOfWeek(now, weekStartsOn)
      return sessionsInRange(sessions, from, addDays(from, 7)).length
    }
    case 'sessions_total':
      return sessionsInRange(sessions, new Date(goal.createdAt), new Date(8.64e15)).length
    default:
      return goal.current
  }
}

export function goalProgress(goal: Goal, sessions: WorkoutSession[], weekStartsOn: WeekStart, now = new Date()): GoalProgress {
  const current = goalCurrentValue(goal, sessions, weekStartsOn, now)
  const ratio = goal.target > 0 ? current / goal.target : 0
  const daysLeft = goal.deadline ? diffInDays(now, new Date(goal.deadline)) : undefined
  return {
    current,
    target: goal.target,
    ratio,
    pct: Math.max(0, Math.min(100, Math.round(ratio * 100))),
    reached: ratio >= 1,
    daysLeft,
    overdue: goal.status === 'active' && daysLeft !== undefined && daysLeft < 0 && ratio < 1,
  }
}

export type PeriodKey = '7d' | '30d' | '90d' | '12m' | 'all'
export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: '90d', label: '90 dias' },
  { key: '12m', label: '12 meses' },
  { key: 'all', label: 'Tudo' },
]

export function periodRange(key: PeriodKey, now = new Date()): { from: Date; to: Date } {
  const to = now
  const today = startOfDay(now)
  switch (key) {
    case '7d':
      return { from: addDays(today, -6), to }
    case '30d':
      return { from: addDays(today, -29), to }
    case '90d':
      return { from: addDays(today, -89), to }
    case '12m':
      return { from: new Date(today.getFullYear() - 1, today.getMonth(), today.getDate() + 1), to }
    default:
      return { from: new Date(0), to }
  }
}

export function periodSummary(sessions: WorkoutSession[], tasks: Task[], goals: Goal[], from: Date, to: Date) {
  const list = sessionsInRange(sessions, from, to)
  const totalSeconds = list.reduce((s, x) => s + (x.durationSeconds ?? 0), 0)
  const volume = list.reduce((s, x) => s + sessionVolume(x), 0)
  const tp = taskProgress(tasks, from, to)
  const goalsCompleted = goals.filter((g) => g.status === 'completed' && g.completedAt && new Date(g.completedAt) >= from && new Date(g.completedAt) <= to).length
  const days = Math.max(1, diffInDays(from, to) + 1)
  return {
    sessions: list,
    count: list.length,
    totalSeconds,
    avgSeconds: list.length ? totalSeconds / list.length : 0,
    volume,
    perWeek: list.length / (days / 7),
    tasksDone: tp.done,
    tasksTotal: tp.total,
    goalsCompleted,
    activeDays: new Set(list.map((s) => toDateKey(sessionDate(s)))).size,
  }
}
