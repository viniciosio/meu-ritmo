import { describe, expect, it } from 'vitest'
import { createScheduleItem, deleteScheduleOccurrence, expandSchedule, rescheduleOccurrence, updateScheduleItem, type ScheduleInput } from '../schedule'

const base: ScheduleInput = {
  title: 'Treino A',
  type: 'workout',
  dateKey: '2026-11-16', // Monday
  startTime: '18:30',
  endTime: '19:30',
  recurrence: 'weekly',
  reminderMinutes: 30,
}

describe('schedule', () => {
  it('expands weekly items on the same weekday and keeps the time', () => {
    const items = createScheduleItem([], base)
    const occ = expandSchedule(items, '2026-11-16', '2026-12-06')
    expect(occ.map((o) => o.dateKey)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30'])
    expect(occ[1].start.getHours()).toBe(18)
    expect(occ[1].end!.getTime() - occ[1].start.getTime()).toBe(60 * 60 * 1000)
  })

  it('does not expand before the series start', () => {
    const items = createScheduleItem([], base)
    expect(expandSchedule(items, '2026-11-01', '2026-11-15')).toHaveLength(0)
  })

  it('deleting one weekly occurrence adds an exception', () => {
    const items = createScheduleItem([], base)
    const after = deleteScheduleOccurrence(items, items[0].id, '2026-11-23', 'single')
    expect(expandSchedule(after, '2026-11-16', '2026-11-30').map((o) => o.dateKey)).toEqual(['2026-11-16', '2026-11-30'])
    expect(deleteScheduleOccurrence(items, items[0].id, '2026-11-23', 'all')).toHaveLength(0)
  })

  it('rescheduling a single occurrence moves only that day', () => {
    const items = createScheduleItem([], base)
    const after = rescheduleOccurrence(items, items[0].id, '2026-11-23', '2026-11-24', '07:00', 'single')
    const occ = expandSchedule(after, '2026-11-16', '2026-11-30')
    expect(occ.map((o) => o.dateKey)).toEqual(['2026-11-16', '2026-11-24', '2026-11-30'])
    expect(occ[1].start.getHours()).toBe(7)
  })

  it('editing a weekly item from a later occurrence keeps its original start', () => {
    const items = createScheduleItem([], base)
    const after = updateScheduleItem(items, items[0].id, { ...base, dateKey: '2026-11-30', startTime: '19:00' })
    const occ = expandSchedule(after, '2026-11-16', '2026-11-30')
    expect(occ).toHaveLength(3)
    expect(occ[0].start.getHours()).toBe(19)
  })
})
