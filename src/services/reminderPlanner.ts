/**
 * Decides which reminders should exist, from real data. Pure and platform-agnostic:
 * the native layer schedules them in the OS; the web layer shows them while the app is open.
 */
import { addDays, combineDateTime, formatTime, toDateKey } from '@/lib/date'
import type { FytroData } from '@/types'
import { expandSchedule } from './schedule'
import { completedSessions } from './metrics'
import { visibleTasks } from './tasks'

export type ReminderKind = 'schedule' | 'task' | 'missed_workout'

export interface PlannedReminder {
  /** Stable string key (used to derive the numeric OS id). */
  key: string
  /** Positive 31-bit integer — required by Android/iOS notification APIs. */
  id: number
  kind: ReminderKind
  at: Date
  title: string
  body: string
  /** In-app route opened when the notification is tapped. */
  href: string
}

/** iOS keeps at most 64 pending local notifications per app; stay below it. */
export const MAX_PLANNED = 60
export const HORIZON_DAYS = 7

/** FNV-1a hash → positive 31-bit int (never 0). */
export function reminderId(key: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h & 0x7fffffff) || 1
}

function minutesLabel(m: number) {
  if (m <= 0) return 'agora'
  if (m < 60) return `em ${m} min`
  const h = m / 60
  return Number.isInteger(h) ? `em ${h} h` : `em ${m} min`
}

export function planReminders(data: Pick<FytroData, 'user' | 'schedule' | 'tasks' | 'sessions'>, from: Date = new Date()): PlannedReminder[] {
  const prefs = data.user.preferences
  if (!prefs.notificationsEnabled) return []
  const until = addDays(from, HORIZON_DAYS)
  const fromKey = toDateKey(from)
  const toKey = toDateKey(until)
  const out: PlannedReminder[] = []
  const push = (r: Omit<PlannedReminder, 'id'>) => {
    if (r.at > from && r.at <= until) out.push({ ...r, id: reminderId(r.key) })
  }

  // 1) Agenda items with a reminder (workouts and activities)
  const occurrences = expandSchedule(data.schedule, fromKey, toKey)
  for (const o of occurrences) {
    const m = o.item.reminderMinutes
    if (o.item.type === 'rest' || m === null || m === undefined) continue
    const isWorkout = o.item.type === 'workout'
    push({
      key: `sch:${o.item.id}:${o.dateKey}`,
      kind: 'schedule',
      at: new Date(o.start.getTime() - m * 60_000),
      title: `${o.item.title} ${minutesLabel(m)}`,
      body: isWorkout ? `Treino às ${formatTime(o.start)}` : `Começa às ${formatTime(o.start)}`,
      href: '/',
    })
  }

  // 2) Pending tasks that have a time
  if (prefs.taskReminders !== false) {
    for (const t of visibleTasks(data.tasks)) {
      if (t.status !== 'pending' || !t.hasTime) continue
      push({
        key: `task:${t.id}`,
        kind: 'task',
        at: new Date(t.scheduledAt),
        title: t.title,
        body: t.description || 'Tarefa agendada para agora',
        href: '/tarefas',
      })
    }
  }

  // 3) "Ainda não treinou hoje" on days with a planned workout and no finished session
  if (prefs.missedWorkoutReminder !== false) {
    const time = prefs.missedWorkoutTime ?? '20:00'
    const doneDays = new Set(completedSessions(data.sessions).map((s) => toDateKey(s.finishedAt!)))
    const workoutDays = new Map<string, string>()
    for (const o of occurrences) if (o.item.type === 'workout' && !workoutDays.has(o.dateKey)) workoutDays.set(o.dateKey, o.item.title)
    for (const [dateKey, title] of workoutDays) {
      if (doneDays.has(dateKey)) continue
      push({
        key: `missed:${dateKey}`,
        kind: 'missed_workout',
        at: new Date(combineDateTime(dateKey, time)),
        title: 'Treino de hoje ainda não registrado',
        body: `${title} está na sua rotina e ainda não foi registrado.`,
        href: '/treinos',
      })
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_PLANNED)
}
