import { describe, expect, it } from 'vitest'
import exercisesJson from '../calisthenics/exercises.json'
import programsJson from '../calisthenics/programs.json'
import { CALISTHENICS_EXERCISES, CALISTHENICS_PROGRAMS, HOME_PATH, calId, validateCalisthenics } from '../calisthenics'
import { EXERCISE_BY_ID } from '../exercises'
import { PROGRAM_BY_ID } from '../programs'
import { formatPrescription } from '@/services/readyPrograms'

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

describe('Calistenia em casa — package data', () => {
  it('the delivered JSON is valid and every program references existing exercises', () => {
    expect(validateCalisthenics(exercisesJson, programsJson)).toEqual([])
    expect(CALISTHENICS_PROGRAMS).toHaveLength(programsJson.programs.length)
    expect(CALISTHENICS_EXERCISES).toHaveLength(exercisesJson.exercises.length)
  })

  it('detects a broken reference, duplicated ids and a prescription with both reps and duration', () => {
    const progs = clone(programsJson)
    progs.programs[0].exerciseList[0].exerciseId = 'nao-existe'
    expect(validateCalisthenics(exercisesJson, progs).map((i) => i.message).join()).toMatch(/"nao-existe" não existe/)

    const exs = clone(exercisesJson)
    exs.exercises.push(clone(exs.exercises[0]))
    expect(validateCalisthenics(exs, programsJson).map((i) => i.message).join()).toMatch(/duplicado/)

    const both = clone(programsJson) as { programs: { exerciseList: Record<string, unknown>[] }[] }
    both.programs[0].exerciseList[0].durationSeconds = 30
    expect(validateCalisthenics(exercisesJson, both).length).toBeGreaterThan(0)
  })

  it('the "Em casa" path places every program exactly once', () => {
    const placed = HOME_PATH.flatMap((s) => s.programIds)
    expect([...placed].sort()).toEqual(programsJson.programs.map((p) => p.id).sort())
    const broken = [{ ...HOME_PATH[0], programIds: ['full-body-beginner', 'full-body-beginner'] }, ...HOME_PATH.slice(1)]
    expect(validateCalisthenics(exercisesJson, programsJson, broken).some((i) => /aparece 2/.test(i.message))).toBe(true)
  })

  it('ids are namespaced so they never clash with the gym library ("plank" exists in both)', () => {
    expect(EXERCISE_BY_ID.plank.name).toBe('Prancha')
    expect(EXERCISE_BY_ID[calId('plank')].name).toBe('Prancha abdominal')
    for (const p of CALISTHENICS_PROGRAMS) for (const e of p.days[0].exercises) expect(EXERCISE_BY_ID[e.exerciseId], e.exerciseId).toBeDefined()
  })

  it('keeps timed sets, reps per side, household objects and media placeholders', () => {
    const fb = PROGRAM_BY_ID['cal-full-body-beginner'].days[0].exercises
    expect(formatPrescription(fb.find((e) => e.exerciseId === 'cal-plank')!)).toBe('3 × 20 s')
    expect(formatPrescription(fb.find((e) => e.exerciseId === 'cal-alternating-lunge')!)).toBe('2 × 10 por lado')
    const squat = EXERCISE_BY_ID['cal-squat-basic']
    expect(squat.equipment).toEqual([]) // objects help, never required
    expect(squat.householdItems?.[0]).toMatchObject({ name: 'Cadeira firme' })
    expect(squat.media).toEqual({ image: null, video: null })
    expect(EXERCISE_BY_ID['cal-jumping-jack'].muscleLabels).toEqual(['Corpo inteiro'])
    expect(PROGRAM_BY_ID['cal-legs-glutes'].optionalObjects?.map((o) => o.name)).toEqual(['Mochila com livros', 'Cadeira firme'])
  })
})
