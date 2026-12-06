import { describe, expect, it } from 'vitest'
import { categoryFromText, coverCategory, pickCover, workoutCover, COVERS } from '../workoutCovers'
import type { Workout } from '@/types'

const w = (name: string, extra: Partial<Workout> = {}): Workout => ({
  id: 'w-' + name,
  name,
  exercises: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...extra,
})

describe('workout covers', () => {
  it('bundles photos for every category', () => {
    expect(COVERS.length).toBeGreaterThanOrEqual(50)
    for (const c of ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'full', 'mobility', 'home_full', 'home_legs', 'home_upper', 'home_mobility', 'home_pull'])
      expect(COVERS.some((x) => x.category === c)).toBe(true)
  })

  it('reads the category from the workout name (accents, order, synonyms)', () => {
    expect(categoryFromText('Treino A — Peito e tríceps')).toBe('chest')
    expect(categoryFromText('Tríceps e peito')).toBe('arms')
    expect(categoryFromText('Dia de PERNAS')).toBe('legs')
    expect(categoryFromText('Glúteos e posterior')).toBe('legs')
    expect(categoryFromText('Costas + bíceps')).toBe('back')
    expect(categoryFromText('Corrida leve 5 km')).toBe('cardio')
    expect(categoryFromText('Alongamento matinal')).toBe('mobility')
    expect(categoryFromText('HIIT funcional')).toBe('full')
    expect(categoryFromText('Treino B')).toBeUndefined()
  })

  it('falls back to muscle group, then exercises, then full body', () => {
    expect(coverCategory(w('Treino B', { muscleGroup: 'Ombros' }))).toBe('shoulders')
    const lib = [{ id: 'e1', name: 'Agachamento livre', createdAt: '' }, { id: 'e2', name: 'Rosca direta', muscleGroup: 'Bíceps', createdAt: '' }]
    const ex = (id: string, sets: number) => ({ id: id + sets, exerciseId: id, order: 0, plannedSets: sets, plannedReps: 10, restSeconds: 60 })
    expect(coverCategory(w('Treino C', { exercises: [ex('e1', 5), ex('e2', 3)] }), lib)).toBe('legs')
    expect(coverCategory(w('Treino D'))).toBe('full')
  })

  it('picks a stable photo and respects the user choice', () => {
    const a = workoutCover(w('Peito'))!
    expect(workoutCover(w('Peito'))!.id).toBe(a.id)
    expect(a.category).toBe('chest')
    expect(workoutCover(w('Peito', { coverId: 'cardio-10225452' }))!.id).toBe('cardio-10225452')
    expect(pickCover('chest', 'x')?.category).toBe('chest')
  })
})

describe('catalog program covers', () => {
  it('gives every program its own photo, from its own environment', async () => {
    const { PROGRAMS } = await import('@/catalog/programs')
    const { programCover } = await import('@/services/workoutCovers')
    const ids = PROGRAMS.map((p) => programCover(p)?.id)
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(PROGRAMS.length)
    for (const p of PROGRAMS) {
      expect(programCover(p)!.category.startsWith('home_')).toBe(p.environment === 'home')
      expect(programCover(p)!.category).not.toBe('cardio')
    }
  })
})

describe('calisthenics covers', () => {
  it('each home program has its own bodyweight-only photo (no bands or dumbbells), kept by its copies', async () => {
    const { PROGRAMS, PROGRAM_BY_ID } = await import('@/catalog/programs')
    const { programCover, PROGRAM_COVER_IDS, workoutCover } = await import('@/services/workoutCovers')
    const { addProgram } = await import('@/services/readyPrograms')
    const home = PROGRAMS.filter((p) => p.environment === 'home')
    for (const p of home) expect(programCover(p)?.id, p.id).toBe(PROGRAM_COVER_IDS[p.id])
    expect(new Set(home.map((p) => programCover(p)?.id)).size).toBe(home.length)
    const res = addProgram({ workouts: [], exercises: [], schedule: [], programs: [] }, PROGRAM_BY_ID['cal-legs-glutes'])
    expect(workoutCover(res.workouts[0], res.exercises)?.id).toBe('home_legs-4534632')
  })
})
