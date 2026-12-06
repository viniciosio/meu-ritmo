import { toDateKey } from '@/lib/date'
import type { ScheduleItem, ScheduleOccurrence, Task, WorkoutSession } from '@/types'
import { expandSchedule } from './schedule'
import { taskDateKey, visibleTasks } from './tasks'
import { completedSessions } from './metrics'

export interface DaySummary {
  key: string
  date: Date
  occurrences: ScheduleOccurrence[]
  tasks: Task[]
  sessions: WorkoutSession[]
  hasWorkout: boolean
  isRest: boolean
  tasksDone: number
}

/** Aggregates agenda, tasks and finished sessions for each given day. */
export function summarizeDays(
  days: Date[],
  data: { schedule: ScheduleItem[]; tasks: Task[]; sessions: WorkoutSession[] },
): DaySummary[] {
  if (!days.length) return []
  const fromKey = toDateKey(days[0])
  const toKey = toDateKey(days[days.length - 1])
  const occs = expandSchedule(data.schedule, fromKey, toKey)
  const tasks = visibleTasks(data.tasks)
  const sessions = completedSessions(data.sessions)
  return days.map((date) => {
    const key = toDateKey(date)
    const dayOccs = occs.filter((o) => o.dateKey === key)
    const dayTasks = tasks.filter((t) => taskDateKey(t) === key)
    return {
      key,
      date,
      occurrences: dayOccs,
      tasks: dayTasks,
      sessions: sessions.filter((s) => toDateKey(s.finishedAt ?? s.startedAt) === key),
      hasWorkout: dayOccs.some((o) => o.item.type === 'workout'),
      isRest: dayOccs.some((o) => o.item.type === 'rest'),
      tasksDone: dayTasks.filter((t) => t.status === 'completed').length,
    }
  })
}
