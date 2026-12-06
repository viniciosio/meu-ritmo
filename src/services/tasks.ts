/** Task domain logic — pure functions over the task collection. */
import { addDays, combineDateTime, fromDateKey, startOfDay, toDateKey } from '@/lib/date'
import { createId } from '@/lib/id'
import type { Recurrence, Task, TaskPriority } from '@/types'

export interface TaskInput {
  title: string
  description?: string
  dateKey: string
  time?: string
  priority: TaskPriority
  recurrence: Recurrence
}

/** How far ahead recurring tasks are materialized. */
export const RECURRENCE_HORIZON_DAYS = 14

export const taskDateKey = (t: Task) => toDateKey(t.scheduledAt)
export const isVisibleTask = (t: Task) => !t.deletedAt
export const visibleTasks = (tasks: Task[]) => tasks.filter(isVisibleTask)

export function sortTasks(tasks: Task[]): Task[] {
  const prio: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 }
  return [...tasks].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1
    const da = taskDateKey(a)
    const db = taskDateKey(b)
    if (da !== db) return da < db ? -1 : 1
    if (!!a.hasTime !== !!b.hasTime) return a.hasTime ? -1 : 1
    if (a.hasTime && b.hasTime && a.scheduledAt !== b.scheduledAt) return a.scheduledAt < b.scheduledAt ? -1 : 1
    return prio[a.priority] - prio[b.priority]
  })
}

export function isOverdue(t: Task, now: Date = new Date()): boolean {
  if (t.status !== 'pending' || t.deletedAt) return false
  if (t.hasTime) return new Date(t.scheduledAt) < now
  return taskDateKey(t) < toDateKey(now)
}

function step(date: Date, recurrence: Recurrence): Date {
  return addDays(date, recurrence === 'weekly' ? 7 : 1)
}

/**
 * Materializes future occurrences of recurring tasks up to the horizon.
 * Idempotent: never duplicates a (series, day) pair — including soft-deleted occurrences.
 * If the latest occurrence is in the past, generation resumes from today (no backlog of stale tasks).
 */
export function ensureTaskOccurrences(tasks: Task[], now: Date = new Date()): Task[] {
  const horizon = toDateKey(addDays(now, RECURRENCE_HORIZON_DAYS))
  const today = startOfDay(now)
  const bySeries = new Map<string, Task[]>()
  for (const t of tasks) {
    if (!t.seriesId) continue
    const list = bySeries.get(t.seriesId) ?? []
    list.push(t)
    bySeries.set(t.seriesId, list)
  }
  const additions: Task[] = []
  const nowIso = now.toISOString()
  for (const [seriesId, list] of bySeries) {
    const head = list.reduce((a, b) => (a.scheduledAt > b.scheduledAt ? a : b))
    const recurrence = head.recurrence ?? 'none'
    if (recurrence === 'none') continue
    const existing = new Set(list.map(taskDateKey))
    const time = new Date(head.scheduledAt)
    let next = step(fromDateKey(taskDateKey(head)), recurrence)
    while (next < today) next = step(next, recurrence)
    while (toDateKey(next) <= horizon) {
      const key = toDateKey(next)
      if (!existing.has(key)) {
        const at = new Date(next)
        at.setHours(time.getHours(), time.getMinutes(), 0, 0)
        additions.push({
          id: createId('task'),
          demo: head.demo,
          title: head.title,
          description: head.description,
          scheduledAt: at.toISOString(),
          hasTime: head.hasTime,
          priority: head.priority,
          status: 'pending',
          recurrence,
          seriesId,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        existing.add(key)
      }
      next = step(next, recurrence)
    }
  }
  return additions.length ? [...tasks, ...additions] : tasks
}

export function createTask(tasks: Task[], input: TaskInput, now: Date = new Date()): { tasks: Task[]; task: Task } {
  const id = createId('task')
  const nowIso = now.toISOString()
  const task: Task = {
    id,
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    scheduledAt: combineDateTime(input.dateKey, input.time),
    hasTime: !!input.time,
    priority: input.priority,
    status: 'pending',
    recurrence: input.recurrence,
    seriesId: input.recurrence !== 'none' ? id : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  }
  return { tasks: ensureTaskOccurrences([...tasks, task], now), task }
}

/**
 * Edits an occurrence. For a recurring series, content changes (title, description, priority, time)
 * also apply to the following pending occurrences; changing recurrence restructures the series.
 */
export function updateTask(tasks: Task[], id: string, input: TaskInput, now: Date = new Date()): Task[] {
  const target = tasks.find((t) => t.id === id)
  if (!target) throw new Error('Tarefa não encontrada.')
  const nowIso = now.toISOString()
  const prevRecurrence = target.recurrence ?? 'none'
  const recurrenceChanged = prevRecurrence !== input.recurrence
  const seriesId = target.seriesId ?? (input.recurrence !== 'none' ? target.id : undefined)
  const newScheduledAt = combineDateTime(input.dateKey, input.time)

  let next = tasks.map((t): Task => {
    if (t.id === id) {
      return {
        ...t,
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        scheduledAt: newScheduledAt,
        hasTime: !!input.time,
        priority: input.priority,
        recurrence: input.recurrence,
        seriesId: input.recurrence === 'none' && !target.seriesId ? undefined : seriesId,
        updatedAt: nowIso,
      }
    }
    return t
  })

  if (target.seriesId) {
    const isFollowingPending = (t: Task) =>
      t.seriesId === target.seriesId && t.id !== id && t.status === 'pending' && !t.deletedAt && t.scheduledAt > target.scheduledAt
    if (recurrenceChanged) {
      // Drop the following pending occurrences; they are regenerated with the new rule (or not at all).
      next = next.filter((t) => !isFollowingPending(t))
      next = next.map((t) => (t.seriesId === target.seriesId ? { ...t, recurrence: input.recurrence, updatedAt: nowIso } : t))
    } else {
      next = next.map((t) => {
        if (!isFollowingPending(t)) return t
        const at = new Date(t.scheduledAt)
        if (input.time) {
          const [h, m] = input.time.split(':').map(Number)
          at.setHours(h, m, 0, 0)
        } else at.setHours(0, 0, 0, 0)
        return {
          ...t,
          title: input.title.trim(),
          description: input.description?.trim() || undefined,
          priority: input.priority,
          hasTime: !!input.time,
          scheduledAt: at.toISOString(),
          updatedAt: nowIso,
        }
      })
    }
  }
  return ensureTaskOccurrences(next, now)
}

export function toggleTask(tasks: Task[], id: string, now: Date = new Date()): Task[] {
  const nowIso = now.toISOString()
  return tasks.map((t) => {
    if (t.id !== id) return t
    return t.status === 'pending'
      ? { ...t, status: 'completed', completedAt: nowIso, updatedAt: nowIso }
      : { ...t, status: 'pending', completedAt: undefined, updatedAt: nowIso }
  })
}

export type DeleteScope = 'single' | 'following'

export function deleteTask(tasks: Task[], id: string, scope: DeleteScope = 'single', now: Date = new Date()): Task[] {
  const target = tasks.find((t) => t.id === id)
  if (!target) return tasks
  const nowIso = now.toISOString()
  if (!target.seriesId) return tasks.filter((t) => t.id !== id)
  if (scope === 'single') {
    // Soft-delete keeps the day "occupied" so the series does not regenerate it.
    return tasks.map((t) => (t.id === id ? { ...t, deletedAt: nowIso, updatedAt: nowIso } : t))
  }
  return tasks
    .filter((t) => !(t.seriesId === target.seriesId && t.scheduledAt >= target.scheduledAt && t.status === 'pending'))
    .filter((t) => t.id !== id)
    .map((t) => (t.seriesId === target.seriesId ? { ...t, recurrence: 'none' as const, updatedAt: nowIso } : t))
}

export const QUICK_TASKS: { title: string; description: string; priority: TaskPriority }[] = [
  { title: 'Aquecimento', description: '5–10 minutos de mobilidade e ativação.', priority: 'medium' },
  { title: 'Treino', description: 'Executar o treino programado.', priority: 'high' },
  { title: 'Cardio', description: '20–30 minutos em ritmo moderado.', priority: 'medium' },
  { title: 'Alongamento', description: 'Alongar os grupos trabalhados.', priority: 'low' },
  { title: 'Registrar cargas', description: 'Anotar as cargas usadas na sessão.', priority: 'medium' },
  { title: 'Preparar próxima sessão', description: 'Separar roupa, garrafa e revisar o treino.', priority: 'low' },
]
