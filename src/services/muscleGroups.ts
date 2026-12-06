/**
 * Browse the gym catalog by body part ("dia de peito", "dia de perna"…): which program days train a
 * group, and which exercises belong to it. Derived from the exercises of each day, never typed by hand.
 */
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import type { ExerciseCategory, ExerciseTemplate, ProgramDay, TrainingProgramTemplate } from '@/catalog/types'

export type BodyGroup = 'peito' | 'costas' | 'pernas' | 'bracos' | 'ombros' | 'abdomen'

export const BODY_GROUPS: { id: BodyGroup; label: string; title: string }[] = [
  { id: 'peito', label: 'Peito', title: 'Treinos de peito' },
  { id: 'costas', label: 'Costas', title: 'Treinos de costas' },
  { id: 'pernas', label: 'Pernas', title: 'Treinos de pernas e glúteos' },
  { id: 'bracos', label: 'Braços', title: 'Treinos de braços' },
  { id: 'ombros', label: 'Ombros', title: 'Treinos de ombros' },
  { id: 'abdomen', label: 'Abdômen', title: 'Treinos de abdômen' },
]

export const isBodyGroup = (v: string | null): v is BodyGroup => BODY_GROUPS.some((g) => g.id === v)

const CATEGORY_GROUP: Partial<Record<ExerciseCategory, BodyGroup>> = {
  chest: 'peito',
  back: 'costas',
  legs: 'pernas',
  glutes: 'pernas',
  arms: 'bracos',
  shoulders: 'ombros',
  core: 'abdomen',
}

/** Words in a day's focus ("Peito e tríceps", "Ênfase em quadríceps") that name a group. */
const FOCUS_WORDS: Record<BodyGroup, RegExp> = {
  peito: /peito/i,
  costas: /costas/i,
  pernas: /perna|quadr[ií]ceps|gl[uú]teo|posterior|inferior/i,
  bracos: /bra[cç]o|b[ií]ceps|tr[ií]ceps/i,
  ombros: /ombro/i,
  abdomen: /abd[oô]men|abdominal|core/i,
}

export const groupOfExercise = (ex: Pick<ExerciseTemplate, 'category'> | undefined): BodyGroup | undefined => (ex ? CATEGORY_GROUP[ex.category] : undefined)

/** How many exercises of the day train the group. */
export function groupCount(day: ProgramDay, group: BodyGroup): number {
  return day.exercises.filter((pe) => groupOfExercise(EXERCISE_BY_ID[pe.exerciseId]) === group).length
}

/**
 * A day is a "group day" when its focus names the group (and at least one exercise trains it), or when
 * more than half of its exercises train the group. Full-body days don't count as a group day.
 */
export function dayTrainsGroup(day: ProgramDay, group: BodyGroup): boolean {
  const n = groupCount(day, group)
  if (n === 0) return false
  return FOCUS_WORDS[group].test(day.focus ?? '') || n / day.exercises.length > 0.5
}

/** The bodyweight program of the "Em casa" tab for the same body part. */
export const HOME_PROGRAM_FOR_GROUP: Record<BodyGroup, string> = {
  peito: 'cal-upper-body',
  costas: 'cal-upper-body',
  bracos: 'cal-upper-body',
  ombros: 'cal-upper-body',
  pernas: 'cal-legs-glutes',
  abdomen: 'cal-core-abs',
}

export interface GroupDay {
  program: TrainingProgramTemplate
  day: ProgramDay
  /** exercises of the day that train the group */
  count: number
}

const LEVEL_ORDER = { beginner: 0, all: 1, intermediate: 2, advanced: 3 } as const

/** Program days that train a group, the most focused first (then easier programs first). */
export function daysForGroup(programs: TrainingProgramTemplate[], group: BodyGroup): GroupDay[] {
  return programs
    .flatMap((program) => program.days.filter((d) => dayTrainsGroup(d, group)).map((day) => ({ program, day, count: groupCount(day, group) })))
    .sort((a, b) => b.count / b.day.exercises.length - a.count / a.day.exercises.length || LEVEL_ORDER[a.program.level] - LEVEL_ORDER[b.program.level])
}

/** Exercises of a group used in these programs, the most used first. */
export function exercisesForGroup(programs: TrainingProgramTemplate[], group: BodyGroup): ExerciseTemplate[] {
  const usage = new Map<string, number>()
  for (const p of programs) for (const d of p.days) for (const pe of d.exercises) {
    const ex = EXERCISE_BY_ID[pe.exerciseId]
    if (groupOfExercise(ex) === group) usage.set(ex.id, (usage.get(ex.id) ?? 0) + 1)
  }
  return [...usage.entries()].sort((a, b) => b[1] - a[1] || EXERCISE_BY_ID[a[0]].name.localeCompare(EXERCISE_BY_ID[b[0]].name)).map(([id]) => EXERCISE_BY_ID[id])
}
