/**
 * Optional demonstration dataset. Every record is flagged `demo: true`, the UI shows a banner while
 * any demo record exists, and `removeDemoData` strips them without touching the user's own records.
 */
import { addDays, combineDateTime, startOfWeek, toDateKey } from '@/lib/date'
import { createId } from '@/lib/id'
import type { Exercise, FytroData, Goal, ScheduleItem, Task, Workout, WorkoutSession } from '@/types'
import { ensureTaskOccurrences } from './tasks'

type Data = Omit<FytroData, 'user'>

interface ExSeed {
  name: string
  group: string
  sets: number
  reps: number | string
  kg?: number
  rest: number
}

const WORKOUTS: { name: string; group: string; description: string; exercises: ExSeed[] }[] = [
  {
    name: 'Treino A — Peito e tríceps',
    group: 'Peito',
    description: 'Empurrar: foco em peitoral e tríceps.',
    exercises: [
      { name: 'Supino reto', group: 'Peito', sets: 4, reps: 10, kg: 50, rest: 90 },
      { name: 'Supino inclinado com halteres', group: 'Peito', sets: 3, reps: 12, kg: 18, rest: 75 },
      { name: 'Crucifixo na máquina', group: 'Peito', sets: 3, reps: 12, kg: 35, rest: 60 },
      { name: 'Tríceps na polia', group: 'Tríceps', sets: 3, reps: 12, kg: 25, rest: 60 },
    ],
  },
  {
    name: 'Treino B — Costas e bíceps',
    group: 'Costas',
    description: 'Puxar: dorsais, romboides e bíceps.',
    exercises: [
      { name: 'Puxada frontal', group: 'Costas', sets: 4, reps: 10, kg: 55, rest: 90 },
      { name: 'Remada curvada', group: 'Costas', sets: 3, reps: 10, kg: 40, rest: 90 },
      { name: 'Rosca direta', group: 'Bíceps', sets: 3, reps: 12, kg: 20, rest: 60 },
    ],
  },
  {
    name: 'Treino C — Pernas',
    group: 'Pernas',
    description: 'Membros inferiores completos.',
    exercises: [
      { name: 'Agachamento livre', group: 'Pernas', sets: 4, reps: 8, kg: 60, rest: 120 },
      { name: 'Leg press 45°', group: 'Pernas', sets: 3, reps: 12, kg: 140, rest: 90 },
      { name: 'Cadeira extensora', group: 'Pernas', sets: 3, reps: 15, kg: 40, rest: 60 },
      { name: 'Prancha', group: 'Abdômen', sets: 3, reps: '45s', rest: 45 },
    ],
  },
]

export function buildDemoData(now = new Date()): Data {
  const nowIso = now.toISOString()
  const exercises: Exercise[] = []
  const exId = (seed: ExSeed) => {
    let ex = exercises.find((e) => e.name === seed.name)
    if (!ex) {
      ex = { id: createId('ex'), demo: true, name: seed.name, muscleGroup: seed.group, createdAt: nowIso }
      exercises.push(ex)
    }
    return ex.id
  }

  const workouts: Workout[] = WORKOUTS.map((w) => ({
    id: createId('wk'),
    demo: true,
    name: w.name,
    description: w.description,
    muscleGroup: w.group,
    exercises: w.exercises.map((e, i) => ({
      id: createId('wex'),
      exerciseId: exId(e),
      order: i,
      plannedSets: e.sets,
      plannedReps: e.reps,
      plannedWeight: e.kg,
      restSeconds: e.rest,
    })),
    createdAt: addDays(now, -42).toISOString(),
    updatedAt: addDays(now, -42).toISOString(),
  }))

  // Weekly routine anchored on the current week: Mon A, Wed B, Fri C, Sun rest, Tue cardio.
  const monday = startOfWeek(now, 1)
  const anchor = addDays(monday, -35)
  const day = (offset: number) => toDateKey(addDays(anchor, offset))
  const schedule: ScheduleItem[] = [
    { off: 0, w: 0, title: WORKOUTS[0].name, group: 'Peito' },
    { off: 2, w: 1, title: WORKOUTS[1].name, group: 'Costas' },
    { off: 4, w: 2, title: WORKOUTS[2].name, group: 'Pernas' },
  ].map(({ off, w, title, group }) => ({
    id: createId('sch'),
    demo: true,
    title,
    type: 'workout' as const,
    startsAt: combineDateTime(day(off), '18:30'),
    endsAt: combineDateTime(day(off), '19:30'),
    workoutId: workouts[w].id,
    muscleGroup: group,
    recurrence: 'weekly' as const,
    reminderMinutes: 30,
    createdAt: nowIso,
    updatedAt: nowIso,
  }))
  schedule.push(
    {
      id: createId('sch'),
      demo: true,
      title: 'Cardio leve',
      type: 'other',
      startsAt: combineDateTime(day(1), '07:00'),
      endsAt: combineDateTime(day(1), '07:30'),
      muscleGroup: 'Cardio',
      recurrence: 'weekly',
      reminderMinutes: 15,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: createId('sch'),
      demo: true,
      title: 'Descanso',
      type: 'rest',
      startsAt: combineDateTime(day(6), '00:00'),
      recurrence: 'weekly',
      reminderMinutes: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  )

  // Past sessions following the routine with gentle progression; a couple of skipped days.
  const sessions: WorkoutSession[] = []
  const skip = new Set([9, 23])
  for (let off = 0; off < 42; off++) {
    const weekday = off % 7
    const wIndex = weekday === 0 ? 0 : weekday === 2 ? 1 : weekday === 4 ? 2 : -1
    if (wIndex < 0 || skip.has(off)) continue
    const date = addDays(anchor, off)
    const start = new Date(date)
    start.setHours(18, 35 + (off % 3) * 5, 0, 0)
    if (start >= now) continue
    const week = Math.floor(off / 7)
    const seed = WORKOUTS[wIndex]
    const workout = workouts[wIndex]
    const duration = 52 * 60 + ((off * 137) % 900)
    sessions.push({
      id: createId('ses'),
      demo: true,
      workoutId: workout.id,
      workoutName: workout.name,
      muscleGroup: workout.muscleGroup,
      startedAt: start.toISOString(),
      finishedAt: new Date(start.getTime() + duration * 1000).toISOString(),
      durationSeconds: duration,
      status: 'completed',
      exerciseLogs: seed.exercises.map((e, i) => {
        const progressed = e.kg ? Math.round((e.kg * (0.9 + week * 0.025)) * 2) / 2 : undefined
        const reps = typeof e.reps === 'number' ? e.reps : undefined
        return {
          id: createId('log'),
          exerciseId: workout.exercises[i].exerciseId,
          exerciseName: e.name,
          muscleGroup: e.group,
          plannedReps: e.reps,
          plannedWeightKg: e.kg,
          restSeconds: e.rest,
          sets: Array.from({ length: e.sets }, (_, s) => ({
            id: createId('set'),
            setNumber: s + 1,
            repsCompleted: reps !== undefined ? reps - (s === e.sets - 1 && week % 2 ? 2 : 0) : undefined,
            weightKg: progressed,
            completed: true,
            completedAt: new Date(start.getTime() + (i * e.sets + s + 1) * 150_000).toISOString(),
          })),
        }
      }),
    })
  }

  const todayKey = toDateKey(now)
  const mk = (title: string, dateKey: string, time: string | undefined, priority: Task['priority'], recurrence: Task['recurrence'] = 'none', done = false): Task => {
    const id = createId('task')
    return {
      id,
      demo: true,
      title,
      scheduledAt: combineDateTime(dateKey, time),
      hasTime: !!time,
      priority,
      status: done ? 'completed' : 'pending',
      completedAt: done ? combineDateTime(dateKey, time ?? '08:00') : undefined,
      recurrence,
      seriesId: recurrence !== 'none' ? id : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
  }
  const tasks = ensureTaskOccurrences(
    [
      mk('Beber 2,5 L de água', todayKey, undefined, 'medium', 'daily'),
      mk('Aquecimento de mobilidade', todayKey, '18:15', 'medium'),
      mk('Registrar cargas do treino', todayKey, '19:40', 'low'),
      mk('Preparar mochila da academia', toDateKey(addDays(now, -1)), '21:00', 'low', 'none', true),
      mk('Alongamento pós-treino', toDateKey(addDays(now, -1)), '19:45', 'low', 'none', true),
      mk('Revisar ficha de pernas', toDateKey(addDays(now, 2)), undefined, 'high'),
    ],
    now,
  )

  const goals: Goal[] = [
    {
      id: createId('goal'),
      demo: true,
      title: 'Treinar 3x por semana',
      metric: 'workouts_per_week',
      target: 3,
      current: 0,
      status: 'active',
      createdAt: addDays(now, -30).toISOString(),
    },
    {
      id: createId('goal'),
      demo: true,
      title: 'Completar 40 treinos',
      metric: 'sessions_total',
      target: 40,
      current: 0,
      deadline: addDays(now, 60).toISOString(),
      status: 'active',
      createdAt: addDays(now, -36).toISOString(),
    },
    {
      id: createId('goal'),
      demo: true,
      title: 'Supino reto com 60 kg',
      description: 'Carga máxima para 8 repetições.',
      metric: 'custom',
      target: 60,
      current: 55,
      unit: 'kg',
      deadline: addDays(now, 45).toISOString(),
      status: 'active',
      createdAt: addDays(now, -20).toISOString(),
    },
  ]

  return { exercises, workouts, tasks, schedule, sessions, goals, programs: [] }
}

const COLLECTIONS = ['exercises', 'workouts', 'tasks', 'schedule', 'sessions', 'goals'] as const

export function hasDemoData(data: Data): boolean {
  return COLLECTIONS.some((k) => data[k].some((r) => r.demo))
}

export function removeDemoData(data: Data): Data {
  return {
    exercises: data.exercises.filter((e) => !e.demo),
    workouts: data.workouts.filter((e) => !e.demo),
    tasks: data.tasks.filter((e) => !e.demo),
    schedule: data.schedule.filter((e) => !e.demo),
    sessions: data.sessions.filter((e) => !e.demo),
    goals: data.goals.filter((e) => !e.demo),
    programs: data.programs.filter((e) => !e.demo),
  }
}
