import { createId } from '@/lib/id'
import { combineDateTime } from '@/lib/date'
import type { Goal, GoalMetric, GoalStatus } from '@/types'

export interface GoalInput {
  title: string
  description?: string
  metric: GoalMetric
  target: number
  current: number
  unit?: string
  deadlineKey?: string
}

export const GOAL_METRIC_LABEL: Record<GoalMetric, string> = {
  workouts_per_week: 'Treinos por semana',
  sessions_total: 'Total de treinos',
  custom: 'Personalizada',
}

export const GOAL_METRIC_HELP: Record<GoalMetric, string> = {
  workouts_per_week: 'Calculada automaticamente com as sessões finalizadas na semana atual.',
  sessions_total: 'Conta automaticamente as sessões finalizadas desde a criação da meta.',
  custom: 'Você atualiza o progresso manualmente (ex.: kg no supino, km corridos).',
}

export function createGoal(goals: Goal[], input: GoalInput, now = new Date()) {
  const nowIso = now.toISOString()
  const goal: Goal = {
    id: createId('goal'),
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    metric: input.metric,
    target: input.target,
    current: input.metric === 'custom' ? input.current : 0,
    unit: input.metric === 'custom' ? input.unit?.trim() || undefined : undefined,
    deadline: input.deadlineKey ? combineDateTime(input.deadlineKey, '23:59') : undefined,
    status: 'active',
    createdAt: nowIso,
    updatedAt: nowIso,
  }
  return [...goals, goal]
}

export function updateGoal(goals: Goal[], id: string, input: GoalInput, now = new Date()) {
  return goals.map((g) =>
    g.id !== id
      ? g
      : {
          ...g,
          title: input.title.trim(),
          description: input.description?.trim() || undefined,
          metric: input.metric,
          target: input.target,
          current: input.metric === 'custom' ? input.current : g.current,
          unit: input.metric === 'custom' ? input.unit?.trim() || undefined : undefined,
          deadline: input.deadlineKey ? combineDateTime(input.deadlineKey, '23:59') : undefined,
          updatedAt: now.toISOString(),
        },
  )
}

export function setGoalStatus(goals: Goal[], id: string, status: GoalStatus, now = new Date()) {
  const nowIso = now.toISOString()
  return goals.map((g) =>
    g.id !== id ? g : { ...g, status, completedAt: status === 'completed' ? nowIso : undefined, updatedAt: nowIso },
  )
}

export function setGoalCurrent(goals: Goal[], id: string, value: number, now = new Date()) {
  return goals.map((g) => (g.id !== id ? g : { ...g, current: Math.max(0, value), updatedAt: now.toISOString() }))
}

export function deleteGoal(goals: Goal[], id: string) {
  return goals.filter((g) => g.id !== id)
}

