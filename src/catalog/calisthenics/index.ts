/**
 * "Calistenia em casa" — package data (exercises.json + programs.json) validated and adapted to the
 * ready-made programs catalog, so the existing pages (catalog, details, exercise sheet, add to my week,
 * sessions) work with it without duplicated components.
 *
 * The JSON files are kept exactly as delivered. Catalog ids get a `cal-` prefix because some exercise
 * ids ("plank", "crunch", "superman") also exist in the gym/home library with different content.
 */
import { z } from 'zod'
import exercisesJson from './exercises.json'
import programsJson from './programs.json'
import type { CalisthenicsData, Exercise as CalExercise, ExerciseCatalog, WorkoutProgram } from './types'
import type { ExerciseCategory, ExerciseTemplate, MuscleId, ProgramExercise, TrainingProgramTemplate, WorkoutSplit } from '../types'

export const CAL_PREFIX = 'cal-'
export const calId = (packageId: string) => `${CAL_PREFIX}${packageId}`
export const isCalisthenicsId = (id: string) => id.startsWith(CAL_PREFIX)

// ---------- Schema (shape of the delivered JSON) ----------
const difficulty = z.enum(['beginner', 'intermediate', 'advanced'])
const exerciseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  muscleGroups: z.array(z.string()).min(1),
  difficulty,
  description: z.string().min(1),
  execution: z.array(z.string().min(1)).min(1),
  equipment: z.array(z.object({ name: z.string().min(1), purpose: z.string().min(1), safety: z.string().min(1) })),
  adaptations: z.object({ easier: z.string().min(1), harder: z.string().min(1) }),
  safety: z.array(z.string()),
  media: z.object({ image: z.string().nullable(), video: z.string().nullable() }),
})
const prescriptionSchema = z
  .object({
    exerciseId: z.string().min(1),
    sets: z.number().int().min(1).max(10),
    reps: z.number().int().min(1).optional(),
    repsPerSide: z.boolean().optional(),
    durationSeconds: z.number().int().min(5).optional(),
    restSeconds: z.number().int().min(0).max(600),
  })
  .refine((p) => (p.reps != null) !== (p.durationSeconds != null), { message: 'informe reps OU durationSeconds' })
const programSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  subtitle: z.string().min(1),
  level: difficulty,
  durationMinutes: z.number().int().min(5).max(120),
  weeklyFrequency: z.number().int().min(1).max(7),
  objective: z.string().min(1),
  exerciseList: z.array(prescriptionSchema).min(1),
  additionalEquipment: z.array(z.object({ name: z.string().min(1), usage: z.string().min(1) })).optional(),
  safetyNotice: z.array(z.string().min(1)),
})
const dataSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  programs: z.array(programSchema).min(1),
})

// ---------- Organization of the "Em casa" tab (so nobody gets lost) ----------
export type HomeStepId = 'start' | 'region' | 'next'
export interface HomeStep {
  id: HomeStepId
  title: string
  text: string
  /** Package program ids, in display order. */
  programIds: string[]
}
export const HOME_PATH: HomeStep[] = [
  {
    id: 'start',
    title: 'Comece por aqui',
    text: 'Treino do corpo inteiro, 3 vezes por semana com um dia de descanso entre eles.',
    programIds: ['full-body-beginner'],
  },
  {
    id: 'region',
    title: 'Treinos por região',
    text: 'Para reforçar uma parte do corpo. Faça 2 vezes por semana, em dias diferentes do treino de corpo inteiro.',
    programIds: ['upper-body', 'legs-glutes', 'core-abs'],
  },
  {
    id: 'next',
    title: 'Próximo nível',
    text: 'Quando fizer o treino iniciante inteiro com boa técnica, sem dor, por umas 4 semanas.',
    programIds: ['full-body-intermediate'],
  },
]

/** General safety rules for training at home (from the package README). */
export const HOME_SAFETY: string[] = [
  'Objetos da casa são opcionais. Não improvise apoios instáveis.',
  'Cadeira só se for firme, sem rodinhas e encostada na parede. Nunca suba nela.',
  'Mochila íntegra, bem ajustada e com carga leve.',
  'Garrafas íntegras e bem fechadas.',
  'Pare o exercício se sentir dor aguda, tontura ou mal-estar.',
]

// ---------- Validation ----------
export interface CalisthenicsIssue {
  where: string
  message: string
}

/** Checks the JSON shape, duplicated ids, references between programs and exercises, and the tab organization. */
export function validateCalisthenics(exercisesRaw: unknown, programsRaw: unknown, path: HomeStep[] = HOME_PATH): CalisthenicsIssue[] {
  const issues: CalisthenicsIssue[] = []
  const ex = z.object({ exercises: z.array(exerciseSchema) }).safeParse(exercisesRaw)
  const pr = dataSchema.safeParse(programsRaw)
  if (!ex.success) ex.error.issues.forEach((i) => issues.push({ where: `exercises.json:${i.path.join('.')}`, message: i.message }))
  if (!pr.success) pr.error.issues.forEach((i) => issues.push({ where: `programs.json:${i.path.join('.')}`, message: i.message }))
  if (!ex.success || !pr.success) return issues

  const exIds = new Set<string>()
  for (const e of ex.data.exercises) {
    if (exIds.has(e.id)) issues.push({ where: `exercises.json:${e.id}`, message: 'id de exercício duplicado' })
    exIds.add(e.id)
    if (!CATEGORY[e.category]) issues.push({ where: `exercises.json:${e.id}`, message: `categoria desconhecida "${e.category}"` })
    for (const m of e.muscleGroups) if (!(m in MUSCLE)) issues.push({ where: `exercises.json:${e.id}`, message: `grupo muscular desconhecido "${m}"` })
  }
  const prIds = new Set<string>()
  for (const p of pr.data.programs) {
    if (prIds.has(p.id)) issues.push({ where: `programs.json:${p.id}`, message: 'id de programa duplicado' })
    prIds.add(p.id)
    p.exerciseList.forEach((x, i) => {
      if (!exIds.has(x.exerciseId)) issues.push({ where: `programs.json:${p.id}.exerciseList.${i}`, message: `exercício "${x.exerciseId}" não existe no catálogo` })
    })
  }
  const placed = path.flatMap((s) => s.programIds)
  for (const id of placed) if (!prIds.has(id)) issues.push({ where: `HOME_PATH`, message: `programa "${id}" não existe` })
  for (const id of prIds) {
    const n = placed.filter((x) => x === id).length
    if (n !== 1) issues.push({ where: `HOME_PATH`, message: `programa "${id}" aparece ${n} vez(es) na organização da aba (esperado 1)` })
  }
  return issues
}

// ---------- Adapters ----------
const CATEGORY: Record<string, ExerciseCategory> = {
  pernas: 'legs',
  gluteos: 'glutes',
  peito: 'chest',
  costas: 'back',
  bracos: 'arms',
  abdomen: 'core',
  cardio: 'cardio',
}
/** Package muscle names → 3D map regions. null = no single region (shown as text only). */
const MUSCLE: Record<string, MuscleId | null> = {
  quadriceps: 'quads',
  gluteos: 'glutes',
  posterior: 'hamstrings',
  panturrilhas: 'calves',
  adutores: 'adductors',
  abdutores: 'glutes',
  peitoral: 'chest',
  triceps: 'triceps',
  biceps: 'biceps',
  antebracos: 'forearms',
  ombros: 'shoulders',
  costas: 'lower_back',
  abdomen: 'abs',
  obliquos: 'obliques',
  core: 'abs',
  corpo_inteiro: null,
}
const MUSCLE_TEXT: Record<string, string> = {
  quadriceps: 'Quadríceps',
  gluteos: 'Glúteos',
  posterior: 'Posterior de coxa',
  panturrilhas: 'Panturrilhas',
  adutores: 'Adutores',
  abdutores: 'Abdutores',
  peitoral: 'Peitoral',
  triceps: 'Tríceps',
  biceps: 'Bíceps',
  antebracos: 'Antebraços',
  ombros: 'Ombros',
  costas: 'Costas',
  abdomen: 'Abdômen',
  obliquos: 'Oblíquos',
  core: 'Core',
  corpo_inteiro: 'Corpo inteiro',
}
export const muscleText = (m: string) => MUSCLE_TEXT[m] ?? m

function toExercise(e: CalExercise): ExerciseTemplate {
  const mapped = e.muscleGroups.map((m) => MUSCLE[m] ?? null)
  const uniq = (xs: (MuscleId | null)[]) => [...new Set(xs.filter((x): x is MuscleId => !!x))]
  const primary = uniq(mapped.slice(0, 1))
  const secondary = uniq(mapped.slice(1)).filter((m) => !primary.includes(m))
  return {
    id: calId(e.id),
    name: e.name,
    category: CATEGORY[e.category] ?? 'full',
    primaryMuscles: primary,
    secondaryMuscles: secondary,
    equipment: [],
    instructions: e.execution,
    regressionOptions: [e.adaptations.easier],
    progressionOptions: [e.adaptations.harder],
    demo3d: { availability: 'unavailable' },
    description: e.description,
    householdItems: e.equipment,
    safety: e.safety,
    muscleLabels: e.muscleGroups.map(muscleText),
    media: e.media,
  }
}

const SPLIT: Record<string, WorkoutSplit> = {
  'full-body-beginner': 'full_body',
  'full-body-intermediate': 'full_body',
}

function toProgram(p: WorkoutProgram): TrainingProgramTemplate {
  const exercises: ProgramExercise[] = p.exerciseList.map((x, i) => ({
    exerciseId: calId(x.exerciseId),
    order: i + 1,
    sets: x.sets,
    ...(x.reps != null ? { reps: String(x.reps) } : {}),
    ...(x.durationSeconds != null ? { durationSeconds: x.durationSeconds } : {}),
    ...(x.repsPerSide ? { repsPerSide: true } : {}),
    restSeconds: x.restSeconds,
  }))
  const step = HOME_PATH.find((s) => s.programIds.includes(p.id))
  return {
    id: calId(p.id),
    name: p.name,
    subtitle: p.subtitle,
    objective: p.objective,
    description: p.objective,
    modality: p.level === 'intermediate' ? 'intermediate' : 'beginner',
    collections: ['home_workout'],
    split: SPLIT[p.id] ?? 'region',
    level: p.level,
    environment: 'home',
    weeklyFrequency: p.weeklyFrequency,
    estimatedMinutesPerSession: p.durationMinutes,
    tags: ['calistenia', 'peso do corpo', ...(step ? [step.title.toLowerCase()] : [])],
    days: [{ id: 'treino', label: 'Treino', focus: p.subtitle, exercises }],
    safetyNotes: p.safetyNotice,
    optionalObjects: p.additionalEquipment,
    contentReviewStatus: 'draft',
    version: 1,
    sessionMode: 'guided',
  }
}

// ---------- Load once ----------
const issues = validateCalisthenics(exercisesJson, programsJson)
if (issues.length) {
  // Never render a program with broken references; report loudly in development.
  const msg = issues.map((i) => `${i.where}: ${i.message}`).join('\n')
  if (import.meta.env.DEV) throw new Error(`Calistenia em casa: dados inválidos\n${msg}`)
  console.error(`Calistenia em casa: dados inválidos\n${msg}`)
}

const rawExercises = (exercisesJson as ExerciseCatalog).exercises
const rawData = programsJson as CalisthenicsData
const validExerciseIds = new Set(rawExercises.map((e) => e.id))

export const CALISTHENICS_INFO = { name: rawData.name, description: rawData.description }
export const CALISTHENICS_EXERCISES: ExerciseTemplate[] = rawExercises.map(toExercise)
export const CALISTHENICS_PROGRAMS: TrainingProgramTemplate[] = rawData.programs
  .filter((p) => p.exerciseList.every((x) => validExerciseIds.has(x.exerciseId)))
  .map(toProgram)

/** Catalog program id for a step entry (package id → `cal-` id). */
export const homePathProgramIds = (step: HomeStep) => step.programIds.map(calId)
