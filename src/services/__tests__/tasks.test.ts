import { describe, expect, it } from 'vitest'
import { createTask, deleteTask, ensureTaskOccurrences, toggleTask, updateTask, visibleTasks, taskDateKey, isOverdue } from '../tasks'
import { toDateKey, addDays } from '@/lib/date'

const now = new Date(2026, 10, 18, 10, 0) // Wed 18 Nov 2026
const today = toDateKey(now)

describe('tasks', () => {
  it('creates a single task with local date/time', () => {
    const { tasks, task } = createTask([], { title: ' Cardio ', dateKey: today, time: '07:30', priority: 'high', recurrence: 'none' }, now)
    expect(tasks).toHaveLength(1)
    expect(task.title).toBe('Cardio')
    expect(task.hasTime).toBe(true)
    expect(new Date(task.scheduledAt).getHours()).toBe(7)
    expect(task.status).toBe('pending')
  })

  it('generates daily occurrences up to the horizon without duplicates (idempotent)', () => {
    const { tasks } = createTask([], { title: 'Água', dateKey: today, priority: 'low', recurrence: 'daily' }, now)
    expect(tasks).toHaveLength(15) // today + 14 days
    const again = ensureTaskOccurrences(tasks, now)
    expect(again).toBe(tasks)
    const keys = tasks.map(taskDateKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('weekly recurrence steps 7 days', () => {
    const { tasks } = createTask([], { title: 'Revisar ficha', dateKey: today, priority: 'low', recurrence: 'weekly' }, now)
    expect(tasks.map(taskDateKey)).toEqual([today, toDateKey(addDays(now, 7)), toDateKey(addDays(now, 14))])
  })

  it('records completion timestamp and can be undone', () => {
    const { tasks, task } = createTask([], { title: 'Alongar', dateKey: today, priority: 'low', recurrence: 'none' }, now)
    const done = toggleTask(tasks, task.id, now)
    expect(done[0].status).toBe('completed')
    expect(done[0].completedAt).toBe(now.toISOString())
    const undone = toggleTask(done, task.id, now)
    expect(undone[0].status).toBe('pending')
    expect(undone[0].completedAt).toBeUndefined()
  })

  it('deleting a single occurrence soft-deletes it so it is not regenerated', () => {
    const { tasks } = createTask([], { title: 'Água', dateKey: today, priority: 'low', recurrence: 'daily' }, now)
    const last = tasks[tasks.length - 1]
    const after = deleteTask(tasks, last.id, 'single', now)
    expect(visibleTasks(after)).toHaveLength(14)
    expect(ensureTaskOccurrences(after, now)).toHaveLength(15)
    expect(visibleTasks(ensureTaskOccurrences(after, now))).toHaveLength(14)
  })

  it('deleting "this and following" stops the series', () => {
    const { tasks } = createTask([], { title: 'Água', dateKey: today, priority: 'low', recurrence: 'daily' }, now)
    const third = tasks.find((t) => taskDateKey(t) === toDateKey(addDays(now, 2)))!
    const after = deleteTask(tasks, third.id, 'following', now)
    expect(after).toHaveLength(2)
    expect(ensureTaskOccurrences(after, addDays(now, 5))).toHaveLength(2)
  })

  it('editing a series occurrence propagates content to following pending ones', () => {
    const { tasks } = createTask([], { title: 'Água', dateKey: today, priority: 'low', recurrence: 'daily' }, now)
    const updated = updateTask(tasks, tasks[0].id, { title: 'Beber água', dateKey: today, time: '09:00', priority: 'high', recurrence: 'daily' }, now)
    expect(updated.every((t) => t.title === 'Beber água' && t.priority === 'high')).toBe(true)
    expect(updated.every((t) => new Date(t.scheduledAt).getHours() === 9)).toBe(true)
  })

  it('changing recurrence to none removes future pending occurrences', () => {
    const { tasks } = createTask([], { title: 'Água', dateKey: today, priority: 'low', recurrence: 'daily' }, now)
    const updated = updateTask(tasks, tasks[0].id, { title: 'Água', dateKey: today, priority: 'low', recurrence: 'none' }, now)
    expect(updated).toHaveLength(1)
  })

  it('resumes stale series from today instead of backfilling the past', () => {
    const { tasks } = createTask([], { title: 'Água', dateKey: today, priority: 'low', recurrence: 'daily' }, now)
    const later = addDays(now, 60)
    const next = ensureTaskOccurrences(tasks, later)
    const added = next.slice(tasks.length).map(taskDateKey)
    expect(added[0]).toBe(toDateKey(later))
    expect(added).toHaveLength(15)
  })

  it('flags overdue tasks', () => {
    const { tasks } = createTask([], { title: 'Ontem', dateKey: toDateKey(addDays(now, -1)), priority: 'low', recurrence: 'none' }, now)
    expect(isOverdue(tasks[0], now)).toBe(true)
  })
})
