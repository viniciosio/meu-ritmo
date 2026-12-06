/**
 * "Treinos prontos": catalog queries and the "Adicionar aos meus treinos" operation.
 * The catalog (src/catalog) is global and read-only; adding a program creates the user's own
 * Workout copies (one per day), keeps a reference to the template id/version and never overwrites anything.
 */
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import { HOME_EQUIPMENT } from '@/catalog/labels'
import type { Equipment, ExerciseCategory, HomeEquipment, ProgramExercise, TrainingEnvironment, TrainingLevel, TrainingModality, TrainingProgramTemplate, WorkoutSplit } from '@/catalog/types'
import { addDays, startOfDay, toDateKey } from '@/lib/date'
import { createId } from '@/lib/id'
import type { Exercise, FytroData, ScheduleItem, UserProgram, Workout } from '@/types'
import { createScheduleItem } from './schedule'
import { saveWorkout, type WorkoutExerciseInput } from './workouts'

// ---------------------------------------------------------------- equipment

/** Equipment REQUIRED by a program = union of what its exercises require (never declared by hand). */
export function requiredEquipment(program: TrainingProgramTemplate): Equipment[] {
  const set = new Set<Equipment>()
  for (const d of program.days) for (const pe of d.exercises) for (const eq of EXERCISE_BY_ID[pe.exerciseId]?.equipment ?? []) set.add(eq)
  return [...set]
}

/** Helpful but optional items (e.g. mat), excluding what is already required. */
export function optionalEquipment(program: TrainingProgramTemplate): Equipment[] {
  const req = new Set(requiredEquipment(program))
  const set = new Set<Equipment>()
  for (const d of program.days) for (const pe of d.exercises) for (const eq of EXERCISE_BY_ID[pe.exerciseId]?.optionalEquipment ?? []) if (!req.has(eq)) set.add(eq)
  return [...set]
}

const isHomeEquipment = (e: Equipment): e is HomeEquipment => (HOME_EQUIPMENT as string[]).includes(e)

/** True when every required item is among what the user has. 'none' = the user has nothing. */
export function fitsEquipment(program: TrainingProgramTemplate, available: HomeEquipment[] | 'none'): boolean {
  if (program.environment === 'gym') return false
  const req = requiredEquipment(program)
  if (req.some((e) => !isHomeEquipment(e))) return false
  if (available === 'none') return req.length === 0
  return req.every((e) => available.includes(e as HomeEquipment))
}

/**
 * Selecting "Nenhum equipamento" is exclusive: it clears every other item, and picking any
 * item clears "Nenhum".
 */
export function toggleEquipment(current: HomeEquipment[] | 'none' | null, item: HomeEquipment | 'none'): HomeEquipment[] | 'none' | null {
  if (item === 'none') return current === 'none' ? null : 'none'
  const list = current === 'none' || current === null ? [] : current
  const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
  return next.length ? next : null
}

// ---------------------------------------------------------------- collections & filters

const LEVEL_COLLECTION: Partial<Record<TrainingLevel, TrainingModality>> = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  advanced: 'advanced',
}

/** All collections a program belongs to (one record, many collections). */
export function collectionsOf(p: TrainingProgramTemplate): TrainingModality[] {
  const set = new Set<TrainingModality>([p.modality, ...(p.collections ?? [])])
  const lv = LEVEL_COLLECTION[p.level]
  if (lv) set.add(lv)
  if (p.environment !== 'gym') set.add('home_workout')
  return [...set]
}

export interface ProgramFilters {
  query?: string
  collection?: TrainingModality | ''
  level?: TrainingLevel | ''
  frequency?: number | null
  environment?: Exclude<TrainingEnvironment, 'both'> | ''
  split?: WorkoutSplit | ''
  /** Home equipment the user has; null = no equipment filter. */
  equipment?: HomeEquipment[] | 'none' | null
}

const norm = (s: string) =>
  s
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

export function frequenciesOf(p: TrainingProgramTemplate): number[] {
  return p.frequencyOptions ?? [p.weeklyFrequency]
}

export function matchesQuery(p: TrainingProgramTemplate, query: string): boolean {
  const q = norm(query.trim())
  if (!q) return true
  const hay = [p.name, p.description, ...p.tags, ...p.days.flatMap((d) => [d.label, d.focus, ...d.exercises.map((e) => EXERCISE_BY_ID[e.exerciseId]?.name ?? '')])]
  return hay.some((h) => norm(h).includes(q))
}

export function filterPrograms(programs: TrainingProgramTemplate[], f: ProgramFilters): TrainingProgramTemplate[] {
  return programs.filter((p) => {
    if (f.query && !matchesQuery(p, f.query)) return false
    if (f.collection && !collectionsOf(p).includes(f.collection)) return false
    // "Nível adaptável" programs suit every level
    if (f.level && p.level !== f.level && p.level !== 'all') return false
    if (f.frequency && !frequenciesOf(p).includes(f.frequency)) return false
    if (f.environment === 'home' && p.environment === 'gym') return false
    if (f.environment === 'gym' && p.environment === 'home') return false
    if (f.split && p.split !== f.split) return false
    if (f.equipment && !fitsEquipment(p, f.equipment)) return false
    return true
  })
}

// ---------------------------------------------------------------- presentation helpers

export function formatPrescription(pe: Pick<ProgramExercise, 'sets' | 'reps' | 'durationSeconds' | 'repsPerSide'>): string {
  if (pe.durationSeconds) {
    const d = pe.durationSeconds
    const time = d >= 120 && d % 60 === 0 ? `${d / 60} min` : `${d} s`
    return pe.sets > 1 ? `${pe.sets} × ${time}` : time
  }
  return `${pe.sets} × ${pe.reps ?? '—'}${pe.repsPerSide ? ' por lado' : ''}`
}

export function formatRest(seconds: number): string {
  if (!seconds) return 'Sem descanso'
  if (seconds < 60) return `${seconds} s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s ? `${m} min ${s} s` : `${m} min`
}

/** Suggested weekdays (0=Sun) for a weekly frequency, spreading rest days. */
export function weekdaysFor(frequency: number): number[] {
  const map: Record<number, number[]> = {
    1: [3],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 4, 5],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  }
  return map[Math.min(7, Math.max(1, frequency))]
}

/** "A, B e C" */
export function joinLabels(labels: string[]): string {
  return labels.length <= 1 ? (labels[0] ?? '') : `${labels.slice(0, -1).join(', ')} e ${labels[labels.length - 1]}`
}

/**
 * What each day of a program trains, for cards and lists: "A · Peito e tríceps", "B · Costas e bíceps"…
 * Days in a row with the same focus are merged ("A, B e C · Corpo inteiro").
 */
export function daySummary(p: Pick<TrainingProgramTemplate, 'days'>): { labels: string[]; focus: string }[] {
  const out: { labels: string[]; focus: string }[] = []
  for (const d of p.days) {
    const focus = d.focus || d.label
    const last = out[out.length - 1]
    if (last && last.focus === focus) last.labels.push(d.label)
    else out.push({ labels: [d.label], focus })
  }
  return out
}

/** Weekly plan: which program day happens on which weekday (days rotate when frequency > days). */
export function weeklyPlan(p: TrainingProgramTemplate, frequency = p.weeklyFrequency) {
  return weekdaysFor(frequency).map((weekday, i) => ({ weekday, day: p.days[i % p.days.length] }))
}

// ---------------------------------------------------------------- user copies

/** The user's still-present copy of a template (ignores copies whose workouts were all deleted). */
export function findAddedProgram(data: Pick<FytroData, 'programs' | 'workouts'>, templateId: string): UserProgram | undefined {
  return [...data.programs]
    .filter((up) => up.templateId === templateId && up.workoutIds.some((id) => data.workouts.some((w) => w.id === id)))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))[0]
}

export interface AddProgramOptions {
  /** Sessions per week; must be one of the program's allowed frequencies. */
  frequency?: number
  /** Also add weekly items to the routine. */
  schedule?: { time: string; reminderMinutes: number | null } | null
  /** Explicit consent to add a second copy of an already added program. */
  allowDuplicate?: boolean
}

export class DuplicateProgramError extends Error {
  constructor(public readonly existing: UserProgram) {
    super('Este programa já está nos seus treinos.')
    this.name = 'DuplicateProgramError'
  }
}

/** Short program name used to prefix its workouts (e.g. "Full Body em Casa — 3 dias" → "Full Body em Casa"). */
function shortName(p: TrainingProgramTemplate) {
  return p.name.split(' — ')[0]
}

const FOCUS_GROUP: [RegExp, string][] = [
  [/peito|empurrar|push/i, 'Peito'],
  [/costas|puxar|pull/i, 'Costas'],
  [/perna|quadr|inferior|legs|posterior|glúteo/i, 'Pernas'],
  [/ombro/i, 'Ombros'],
  [/braço|bíceps|tríceps/i, 'Bíceps'],
  [/mobilidade|coluna|tórax/i, 'Mobilidade'],
  [/circuito|corpo inteiro|full|intervalado|força/i, 'Corpo inteiro'],
]
const CATEGORY_GROUP: Partial<Record<ExerciseCategory, string>> = {
  legs: 'Pernas',
  glutes: 'Glúteos',
  chest: 'Peito',
  back: 'Costas',
  shoulders: 'Ombros',
  core: 'Abdômen',
  cardio: 'Cardio',
  mobility: 'Mobilidade',
  full: 'Corpo inteiro',
}

function muscleGroupFor(focus: string, label: string): string | undefined {
  return FOCUS_GROUP.find(([re]) => re.test(focus) || re.test(label))?.[1]
}

/**
 * Creates the user's copy: one Workout per program day (exercises resolved against the user's
 * exercise library), an optional weekly routine, and a UserProgram linking everything to the template.
 * Existing workouts are never modified.
 */
export function addProgram(
  data: Pick<FytroData, 'workouts' | 'exercises' | 'schedule' | 'programs'>,
  template: TrainingProgramTemplate,
  opts: AddProgramOptions = {},
  now = new Date(),
): { workouts: Workout[]; exercises: Exercise[]; schedule: ScheduleItem[]; programs: UserProgram[]; program: UserProgram } {
  const existing = findAddedProgram(data, template.id)
  if (existing && !opts.allowDuplicate) throw new DuplicateProgramError(existing)
  const frequency = opts.frequency ?? template.weeklyFrequency
  if (!frequenciesOf(template).includes(frequency)) throw new Error('Frequência semanal não disponível para este programa.')

  const userProgramId = createId('uprog')
  const copyIndex = data.programs.filter((p) => p.templateId === template.id).length
  const suffix = existing ? ` (${copyIndex + 1})` : ''
  let state = { workouts: data.workouts, exercises: data.exercises }
  const workoutIdByDay = new Map<string, string>()

  for (const d of template.days) {
    const rows: WorkoutExerciseInput[] = d.exercises.map((pe) => {
      const ex = EXERCISE_BY_ID[pe.exerciseId]
      if (!ex) throw new Error(`Exercício desconhecido no catálogo: ${pe.exerciseId}`)
      return {
        name: ex.name,
        muscleGroup: CATEGORY_GROUP[ex.category] ?? (ex.primaryMuscles.includes('triceps') ? 'Tríceps' : 'Bíceps'),
        sets: pe.sets,
        reps: pe.durationSeconds
          ? formatPrescription({ sets: 1, durationSeconds: pe.durationSeconds })
          : `${pe.reps ?? '10'}${pe.repsPerSide ? ' por lado' : ''}`,
        restSeconds: pe.restSeconds,
        notes: pe.notes,
      }
    })
    const res = saveWorkout(
      state,
      {
        name: `${shortName(template)} · ${d.label}${d.focus && d.focus !== d.label ? ` — ${d.focus}` : ''}${suffix}`,
        description: `${template.name}. Modelo ilustrativo (rascunho): ajuste cargas e volume ao seu nível.`,
        muscleGroup: muscleGroupFor(d.focus, d.label),
        exercises: rows,
      },
      undefined,
      now,
    )
    const workout: Workout = { ...res.workout, source: { templateId: template.id, templateVersion: template.version, dayId: d.id, userProgramId } }
    state = { workouts: res.workouts.map((w) => (w.id === workout.id ? workout : w)), exercises: res.exercises }
    workoutIdByDay.set(d.id, workout.id)
  }

  let schedule = data.schedule
  const scheduleItemIds: string[] = []
  if (opts.schedule) {
    const today = startOfDay(now)
    for (const { weekday, day: d } of weeklyPlan(template, frequency)) {
      // next occurrence of this weekday from today
      const date = addDays(today, (weekday - today.getDay() + 7) % 7)
      const before = schedule.length
      const [h, m] = opts.schedule.time.split(':').map(Number)
      const endMinutes = h * 60 + m + template.estimatedMinutesPerSession
      const endTime = endMinutes < 24 * 60 ? `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}` : undefined
      const w = state.workouts.find((x) => x.id === workoutIdByDay.get(d.id))!
      schedule = createScheduleItem(
        schedule,
        {
          title: w.name,
          type: 'workout',
          dateKey: toDateKey(date),
          startTime: opts.schedule.time,
          endTime,
          workoutId: w.id,
          muscleGroup: w.muscleGroup,
          recurrence: 'weekly',
          reminderMinutes: opts.schedule.reminderMinutes,
        },
        now,
      )
      scheduleItemIds.push(...schedule.slice(before).map((s) => s.id))
    }
  }

  const program: UserProgram = {
    id: userProgramId,
    templateId: template.id,
    templateVersion: template.version,
    name: template.name,
    addedAt: now.toISOString(),
    status: 'active',
    weeklyFrequency: frequency,
    workoutIds: template.days.map((d) => workoutIdByDay.get(d.id)!),
    scheduleItemIds,
  }
  return { workouts: state.workouts, exercises: state.exercises, schedule, programs: [...data.programs, program], program }
}
