/** Weekly routine (agenda) domain logic. Weekly items expand virtually; exceptions skip/move single days. */
import { addDays, combineDateTime, fromDateKey, toDateKey, toTimeValue } from '@/lib/date'
import { createId } from '@/lib/id'
import type { ScheduleItem, ScheduleItemType, ScheduleOccurrence, ScheduleRecurrence } from '@/types'

export interface ScheduleInput {
  title: string
  type: ScheduleItemType
  dateKey: string
  startTime: string
  endTime?: string
  workoutId?: string
  muscleGroup?: string
  notes?: string
  recurrence: ScheduleRecurrence
  reminderMinutes: number | null
}

export const SCHEDULE_TYPE_LABEL: Record<ScheduleItemType, string> = {
  workout: 'Treino',
  task: 'Tarefa',
  rest: 'Descanso',
  other: 'Atividade',
}

function occurrenceOn(item: ScheduleItem, dateKey: string): ScheduleOccurrence {
  const base = new Date(item.startsAt)
  const start = fromDateKey(dateKey)
  start.setHours(base.getHours(), base.getMinutes(), 0, 0)
  let end: Date | undefined
  if (item.endsAt) {
    const durationMs = new Date(item.endsAt).getTime() - base.getTime()
    end = new Date(start.getTime() + durationMs)
  }
  return { item, dateKey, start, end }
}

/** All occurrences between two local date keys (inclusive), sorted by start time. */
export function expandSchedule(items: ScheduleItem[], fromKey: string, toKey: string): ScheduleOccurrence[] {
  const out: ScheduleOccurrence[] = []
  for (const item of items) {
    const itemKey = toDateKey(item.startsAt)
    if (item.recurrence === 'none') {
      if (itemKey >= fromKey && itemKey <= toKey) out.push(occurrenceOn(item, itemKey))
      continue
    }
    const exceptions = new Set(item.exceptions ?? [])
    let cursor = fromDateKey(itemKey >= fromKey ? itemKey : fromKey)
    const weekday = new Date(item.startsAt).getDay()
    while (cursor.getDay() !== weekday) cursor = addDays(cursor, 1)
    while (toDateKey(cursor) <= toKey) {
      const key = toDateKey(cursor)
      if (!exceptions.has(key)) out.push(occurrenceOn(item, key))
      cursor = addDays(cursor, 7)
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime())
}

export function occurrencesOnDay(items: ScheduleItem[], dateKey: string) {
  return expandSchedule(items, dateKey, dateKey)
}

function build(input: ScheduleInput, base: Partial<ScheduleItem>, nowIso: string): ScheduleItem {
  return {
    id: base.id ?? createId('sch'),
    demo: base.demo,
    title: input.title.trim(),
    type: input.type,
    startsAt: combineDateTime(input.dateKey, input.startTime),
    endsAt: input.endTime ? combineDateTime(input.dateKey, input.endTime) : undefined,
    workoutId: input.type === 'workout' ? input.workoutId : undefined,
    muscleGroup: input.muscleGroup || undefined,
    notes: input.notes?.trim() || undefined,
    recurrence: input.recurrence,
    exceptions: input.recurrence === 'weekly' ? base.exceptions : undefined,
    reminderMinutes: input.type === 'rest' ? null : input.reminderMinutes,
    createdAt: base.createdAt ?? nowIso,
    updatedAt: nowIso,
  }
}

export function createScheduleItem(items: ScheduleItem[], input: ScheduleInput, now = new Date()) {
  return [...items, build(input, {}, now.toISOString())]
}

/**
 * Updates the whole item. For weekly items edited from a later occurrence, the series keeps its
 * original start date when the weekday did not change (so past occurrences stay in the agenda).
 */
export function updateScheduleItem(items: ScheduleItem[], id: string, input: ScheduleInput, now = new Date()) {
  return items.map((i) => {
    if (i.id !== id) return i
    let dateKey = input.dateKey
    if (i.recurrence === 'weekly' && input.recurrence === 'weekly' && fromDateKey(dateKey).getDay() === new Date(i.startsAt).getDay()) {
      dateKey = toDateKey(i.startsAt)
    }
    return build({ ...input, dateKey }, i, now.toISOString())
  })
}

export type OccurrenceScope = 'single' | 'all'

export function deleteScheduleOccurrence(
  items: ScheduleItem[],
  id: string,
  dateKey: string,
  scope: OccurrenceScope,
  now = new Date(),
): ScheduleItem[] {
  const item = items.find((i) => i.id === id)
  if (!item) return items
  if (item.recurrence === 'none' || scope === 'all') return items.filter((i) => i.id !== id)
  return items.map((i) =>
    i.id === id
      ? { ...i, exceptions: [...new Set([...(i.exceptions ?? []), dateKey])], updatedAt: now.toISOString() }
      : i,
  )
}

/**
 * Moves an occurrence to another day/time. For weekly items with scope "single",
 * the original day becomes an exception and a one-off copy is created on the new day.
 */
export function rescheduleOccurrence(
  items: ScheduleItem[],
  id: string,
  fromDateKey: string,
  toKey: string,
  toTime: string,
  scope: OccurrenceScope,
  now = new Date(),
): ScheduleItem[] {
  const item = items.find((i) => i.id === id)
  if (!item) return items
  const nowIso = now.toISOString()
  const durationMs = item.endsAt ? new Date(item.endsAt).getTime() - new Date(item.startsAt).getTime() : 0
  const startsAt = combineDateTime(toKey, toTime)
  const endsAt = item.endsAt ? new Date(new Date(startsAt).getTime() + durationMs).toISOString() : undefined

  if (item.recurrence === 'none' || scope === 'all') {
    return items.map((i) => (i.id === id ? { ...i, startsAt, endsAt, updatedAt: nowIso } : i))
  }
  const copy: ScheduleItem = {
    ...item,
    id: createId('sch'),
    recurrence: 'none',
    exceptions: undefined,
    startsAt,
    endsAt,
    createdAt: nowIso,
    updatedAt: nowIso,
  }
  return [
    ...items.map((i) =>
      i.id === id ? { ...i, exceptions: [...new Set([...(i.exceptions ?? []), fromDateKey])], updatedAt: nowIso } : i,
    ),
    copy,
  ]
}

/** Converts an item to form values for a specific occurrence date. */
export function toScheduleInput(item: ScheduleItem, dateKey: string): ScheduleInput {
  return {
    title: item.title,
    type: item.type,
    dateKey,
    startTime: toTimeValue(item.startsAt),
    endTime: item.endsAt ? toTimeValue(item.endsAt) : undefined,
    workoutId: item.workoutId,
    muscleGroup: item.muscleGroup,
    notes: item.notes,
    recurrence: item.recurrence,
    reminderMinutes: item.reminderMinutes ?? null,
  }
}

/** When a workout is deleted, keep agenda entries but drop the dangling link. */
export function unlinkWorkout(items: ScheduleItem[], workoutId: string, now = new Date()): ScheduleItem[] {
  return items.map((i) => (i.workoutId === workoutId ? { ...i, workoutId: undefined, updatedAt: now.toISOString() } : i))
}
