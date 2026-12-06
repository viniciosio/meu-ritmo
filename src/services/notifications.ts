/** In-app notifications derived from real data (no push service). */
import { addDays, formatTime, toDateKey } from '@/lib/date'
import type { Goal, ScheduleItem, Task, WorkoutSession } from '@/types'
import { expandSchedule } from './schedule'
import { isOverdue, visibleTasks } from './tasks'

export type NotificationKind = 'session' | 'overdue' | 'upcoming' | 'goal'

export interface AppNotification {
  id: string
  kind: NotificationKind
  title: string
  description: string
  href: string
  tone: 'primary' | 'warning' | 'danger' | 'accent'
}

export function deriveNotifications(
  data: { tasks: Task[]; schedule: ScheduleItem[]; sessions: WorkoutSession[]; goals: Goal[] },
  now = new Date(),
): AppNotification[] {
  const out: AppNotification[] = []
  const running = data.sessions.find((s) => s.status === 'in_progress')
  if (running) {
    out.push({
      id: `session-${running.id}`,
      kind: 'session',
      title: 'Sessão em andamento',
      description: `${running.workoutName} — continue de onde parou.`,
      href: `/treinos/sessao/${running.id}`,
      tone: 'primary',
    })
  }
  const overdue = visibleTasks(data.tasks).filter((t) => isOverdue(t, now))
  if (overdue.length) {
    out.push({
      id: 'overdue',
      kind: 'overdue',
      title: overdue.length === 1 ? '1 tarefa atrasada' : `${overdue.length} tarefas atrasadas`,
      description: overdue.slice(0, 2).map((t) => t.title).join(', ') + (overdue.length > 2 ? '…' : ''),
      href: '/tarefas?filtro=pendentes',
      tone: 'danger',
    })
  }
  const today = toDateKey(now)
  for (const occ of expandSchedule(data.schedule, today, today)) {
    if (occ.item.type === 'rest' || occ.start < now) continue
    out.push({
      id: `upcoming-${occ.item.id}-${occ.dateKey}`,
      kind: 'upcoming',
      title: `Hoje às ${formatTime(occ.start)}`,
      description: occ.item.title,
      href: '/rotina',
      tone: 'accent',
    })
  }
  const soon = toDateKey(addDays(now, 3))
  for (const g of data.goals) {
    if (g.status !== 'active' || !g.deadline) continue
    const key = toDateKey(g.deadline)
    if (key >= today && key <= soon) {
      out.push({
        id: `goal-${g.id}`,
        kind: 'goal',
        title: 'Prazo de meta próximo',
        description: g.title,
        href: '/metas',
        tone: 'warning',
      })
    }
  }
  return out
}
