import type { Exercise, Goal, Task, Workout } from '@/types'
import { visibleTasks } from './tasks'

export interface SearchResult {
  id: string
  type: 'workout' | 'task' | 'goal' | 'exercise'
  title: string
  subtitle?: string
  href: string
}

const norm = (s: string) =>
  s
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

export function searchAll(
  query: string,
  data: { workouts: Workout[]; tasks: Task[]; goals: Goal[]; exercises: Exercise[] },
  limit = 8,
): SearchResult[] {
  const q = norm(query.trim())
  if (q.length < 2) return []
  const hit = (...parts: (string | undefined)[]) => parts.some((p) => p && norm(p).includes(q))
  const results: SearchResult[] = []
  for (const w of data.workouts)
    if (hit(w.name, w.description, w.muscleGroup))
      results.push({ id: w.id, type: 'workout', title: w.name, subtitle: w.archivedAt ? 'Treino arquivado' : 'Treino', href: `/treinos/${w.id}` })
  for (const e of data.exercises)
    if (hit(e.name, e.muscleGroup)) {
      const w = data.workouts.find((x) => x.exercises.some((we) => we.exerciseId === e.id))
      results.push({ id: e.id, type: 'exercise', title: e.name, subtitle: w ? `Exercício · ${w.name}` : 'Exercício', href: w ? `/treinos/${w.id}` : '/treinos' })
    }
  const seenSeries = new Set<string>()
  for (const t of visibleTasks(data.tasks)) {
    if (!hit(t.title, t.description)) continue
    if (t.seriesId) {
      if (seenSeries.has(t.seriesId)) continue
      seenSeries.add(t.seriesId)
    }
    results.push({ id: t.id, type: 'task', title: t.title, subtitle: 'Tarefa', href: `/tarefas?tarefa=${t.id}` })
  }
  for (const g of data.goals)
    if (hit(g.title, g.description)) results.push({ id: g.id, type: 'goal', title: g.title, subtitle: 'Meta', href: '/metas' })
  return results.slice(0, limit)
}
