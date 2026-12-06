/**
 * Automatic workout covers: each workout gets a real training photo picked from its name
 * (e.g. "Treino A — Peito e tríceps" → bench press), its muscle group, or its exercises.
 * Photos are bundled with the app (Pexels License) — no network needed.
 */
import type { Exercise, Workout } from '@/types'
import type { TrainingProgramTemplate } from '@/catalog/types'
import { PROGRAMS, PROGRAM_BY_ID } from '@/catalog/programs'
import { EXERCISE_BY_ID } from '@/catalog/exercises'

export type CoverCategory =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'cardio'
  | 'full'
  | 'mobility'
  // Home-only photos (real homes: living rooms, mats, dumbbells, bands)
  | 'home_full'
  | 'home_legs'
  | 'home_upper'
  | 'home_mobility'
  | 'home_pull'

export const COVER_CATEGORY_LABEL: Record<CoverCategory, string> = {
  chest: 'Peito',
  back: 'Costas',
  legs: 'Pernas e glúteos',
  shoulders: 'Ombros',
  arms: 'Braços',
  core: 'Abdômen',
  cardio: 'Cardio e corrida',
  full: 'Funcional e corpo inteiro',
  mobility: 'Alongamento e mobilidade',
  home_full: 'Em casa · corpo inteiro',
  home_legs: 'Em casa · pernas e glúteos',
  home_upper: 'Em casa · halteres e elástico',
  home_mobility: 'Em casa · mobilidade',
  home_pull: 'Em casa · barra fixa',
}

/** Gym category → closest home category (home programs never show gym photos). */
export const HOME_EQUIVALENT: Record<CoverCategory, CoverCategory> = {
  chest: 'home_full',
  back: 'home_upper',
  legs: 'home_legs',
  shoulders: 'home_upper',
  arms: 'home_upper',
  core: 'home_full',
  cardio: 'home_full',
  full: 'home_full',
  mobility: 'home_mobility',
  home_full: 'home_full',
  home_legs: 'home_legs',
  home_upper: 'home_upper',
  home_mobility: 'home_mobility',
  home_pull: 'home_pull',
}

export interface CoverImage {
  id: string
  category: CoverCategory
  url: string
}

const files = import.meta.glob('../assets/workouts/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

export const COVERS: CoverImage[] = Object.entries(files)
  .map(([path, url]) => {
    const name = path.split('/').pop()!.replace('.webp', '')
    const [category] = name.split('-') as [CoverCategory]
    return { id: name, category, url }
  })
  .sort((a, b) => a.id.localeCompare(b.id))

const norm = (s: string) =>
  s
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

/** Keywords per category (accent-insensitive, matched as word prefixes). */
const KEYWORDS: [CoverCategory, string[]][] = [
  ['mobility', ['alongamento', 'alongar', 'mobilidade', 'yoga', 'flexibilidade', 'stretch', 'pilates', 'recuperacao']],
  ['cardio', ['cardio', 'corrida', 'correr', 'esteira', 'bike', 'bicicleta', 'aerobico', 'caminhada', 'run', 'spinning', 'eliptico', 'transport']],
  ['full', ['full', 'corpo inteiro', 'funcional', 'crossfit', 'hiit', 'circuito', 'treino total', 'metcon']],
  ['core', ['abdomen', 'abdominal', 'abdominais', 'abs', 'core', 'prancha', 'lombar']],
  ['chest', ['peito', 'peitoral', 'supino', 'chest', 'push', 'crucifixo', 'empurrar']],
  ['back', ['costas', 'dorsal', 'dorsais', 'remada', 'puxada', 'back', 'pull', 'barra fixa', 'puxar']],
  ['legs', ['perna', 'pernas', 'inferiores', 'quadriceps', 'agachamento', 'leg', 'gluteo', 'gluteos', 'posterior', 'panturrilha', 'stiff', 'terra', 'lower']],
  ['shoulders', ['ombro', 'ombros', 'deltoide', 'deltoides', 'desenvolvimento', 'shoulder', 'trapezio']],
  ['arms', ['braco', 'bracos', 'biceps', 'triceps', 'rosca', 'antebraco', 'arm', 'arms']],
]

const MUSCLE_GROUP_CATEGORY: Record<string, CoverCategory> = {
  peito: 'chest',
  costas: 'back',
  ombros: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  pernas: 'legs',
  gluteos: 'legs',
  abdomen: 'core',
  'corpo inteiro': 'full',
  cardio: 'cardio',
  mobilidade: 'mobility',
}

/** The category whose keyword appears first in the text (so "Peito e tríceps" → chest). */
export function categoryFromText(text: string): CoverCategory | undefined {
  const t = ` ${norm(text).replace(/[^a-z0-9 ]+/g, ' ')} `
  let best: { cat: CoverCategory; at: number } | undefined
  for (const [cat, words] of KEYWORDS) {
    for (const w of words) {
      const at = t.indexOf(` ${w}`)
      if (at >= 0 && (!best || at < best.at)) best = { cat, at }
    }
  }
  return best?.cat
}

export function coverCategory(workout: Pick<Workout, 'name' | 'muscleGroup' | 'exercises' | 'description'>, library: Exercise[] = []): CoverCategory {
  const fromName = categoryFromText(workout.name)
  if (fromName) return fromName
  const mg = workout.muscleGroup ? MUSCLE_GROUP_CATEGORY[norm(workout.muscleGroup)] : undefined
  if (mg) return mg
  // Most frequent muscle group / name among its exercises
  const counts = new Map<CoverCategory, number>()
  for (const we of workout.exercises) {
    const ex = library.find((e) => e.id === we.exerciseId)
    const cat = (ex?.muscleGroup && MUSCLE_GROUP_CATEGORY[norm(ex.muscleGroup)]) || (ex && categoryFromText(ex.name))
    if (cat) counts.set(cat, (counts.get(cat) ?? 0) + we.plannedSets)
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
  if (top) return top[0]
  return (workout.description && categoryFromText(workout.description)) || 'full'
}

function hash(s: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

export function coversOf(category: CoverCategory): CoverImage[] {
  return COVERS.filter((c) => c.category === category)
}

/** Stable pick: same workout → same photo; different workouts of a category → varied photos. */
export function pickCover(category: CoverCategory, seed: string): CoverImage | undefined {
  const list = coversOf(category)
  const pool = list.length ? list : COVERS
  return pool.length ? pool[hash(seed) % pool.length] : undefined
}

/** Cover for a workout: the one the user chose, otherwise automatic. */
/**
 * "Calistenia em casa": photos chosen by hand so each one shows only bodyweight training that matches
 * the program (no bands, dumbbells or gym gear). Copies of these programs keep the same photo.
 */
export const PROGRAM_COVER_IDS: Record<string, string> = {
  'cal-full-body-beginner': 'home_full-8173428', // dupla fazendo flexão na sala
  'cal-upper-body': 'home_full-2780762', // flexão no tapete
  'cal-legs-glutes': 'home_legs-4534632', // elevação de quadril (está no programa)
  'cal-core-abs': 'home_full-6739040', // prancha (está no programa)
  'cal-full-body-intermediate': 'home_full-6598979', // flexão em casa
}

export function workoutCover(workout: Workout, library: Exercise[] = []): CoverImage | undefined {
  if (workout.coverId) {
    const chosen = COVERS.find((c) => c.id === workout.coverId)
    if (chosen) return chosen
  }
  const fixed = workout.source && PROGRAM_COVER_IDS[workout.source.templateId]
  if (fixed) {
    const cover = COVERS.find((c) => c.id === fixed)
    if (cover) return cover
  }
  const cat = coverCategory(workout, library)
  // Copies of home programs keep home photos
  const fromHome = workout.source && PROGRAM_BY_ID[workout.source.templateId]?.environment === 'home'
  return pickCover(fromHome ? HOME_EQUIVALENT[cat] : cat, norm(workout.name))
}

/** Cover for a catalog program: home programs use home photos, picked by what the program trains. */
export function programCoverCategory(p: TrainingProgramTemplate): CoverCategory {
  const names = p.days.flatMap((d) => d.exercises.map((e) => EXERCISE_BY_ID[e.exerciseId]?.name ?? ''))
  if (p.environment === 'home') {
    if (p.split === 'mobility_core') return 'home_mobility'
    if (p.days.some((d) => d.exercises.some((e) => EXERCISE_BY_ID[e.exerciseId]?.equipment.includes('pull_up_bar')))) return 'home_pull'
    const cat = categoryFromText(p.name)
    if (cat === 'legs') return 'home_legs'
    const usesWeights = p.days.some((d) => d.exercises.some((e) => (EXERCISE_BY_ID[e.exerciseId]?.equipment.length ?? 0) > 0))
    return usesWeights ? 'home_upper' : 'home_full'
  }
  const cat = categoryFromText(p.name) ?? names.map(categoryFromText).find(Boolean) ?? 'full'
  // Cardio photos are outdoor races; gym programs show people inside the gym
  return cat === 'cardio' ? 'full' : cat
}

const HOME_CATEGORIES: CoverCategory[] = ['home_full', 'home_upper', 'home_legs', 'home_mobility', 'home_pull']

/**
 * Each catalog program gets its own photo: the preferred category first, then
 * (if all of its photos are taken) another photo from the same environment.
 */
const PROGRAM_COVERS: Map<string, CoverImage> = (() => {
  const used = new Set<string>()
  const out = new Map<string, CoverImage>()
  for (const [pid, cid] of Object.entries(PROGRAM_COVER_IDS)) {
    const cover = COVERS.find((c) => c.id === cid)
    if (cover && PROGRAMS.some((p) => p.id === pid)) {
      used.add(cover.id)
      out.set(pid, cover)
    }
  }
  for (const p of PROGRAMS) {
    if (out.has(p.id)) continue
    const cat = programCoverCategory(p)
    const own = coversOf(cat)
    const start = own.length ? hash(p.id) % own.length : 0
    const rotated = own.slice(start).concat(own.slice(0, start))
    const sameEnv = COVERS.filter((c) => c.category !== 'cardio' && HOME_CATEGORIES.includes(c.category) === (p.environment === 'home'))
    const pick = rotated.find((c) => !used.has(c.id)) ?? sameEnv.find((c) => !used.has(c.id)) ?? rotated[0]
    if (pick) {
      used.add(pick.id)
      out.set(p.id, pick)
    }
  }
  return out
})()

export function programCover(p: TrainingProgramTemplate): CoverImage | undefined {
  return PROGRAM_COVERS.get(p.id) ?? pickCover(programCoverCategory(p), p.id)
}

/** Live preview while editing (same result the saved workout will get). */
export function draftCover(name: string, muscleGroup: string | undefined, exerciseNames: string[], coverId?: string | null): { cover?: CoverImage; category: CoverCategory; auto: boolean } {
  if (coverId) {
    const chosen = COVERS.find((c) => c.id === coverId)
    if (chosen) return { cover: chosen, category: chosen.category, auto: false }
  }
  const category =
    categoryFromText(name) ??
    (muscleGroup ? MUSCLE_GROUP_CATEGORY[norm(muscleGroup)] : undefined) ??
    exerciseNames.map(categoryFromText).find(Boolean) ??
    'full'
  return { cover: pickCover(category, norm(name)), category, auto: true }
}

/** Photos for the dashboard header — wide shots of people training. */
export const HERO_COVER_IDS = ['cardio-10225452', 'legs-20817818', 'full-1552242', 'chest-3837757', 'back-19549140', 'full-2294400']
