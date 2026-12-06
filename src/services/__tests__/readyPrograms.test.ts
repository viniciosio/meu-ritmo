import { describe, expect, it } from 'vitest'
import { PROGRAMS, PROGRAM_BY_ID } from '@/catalog/programs'
import { EXERCISES, EXERCISE_BY_ID } from '@/catalog/exercises'
import { HOME_EQUIPMENT, MODALITY_LABEL } from '@/catalog/labels'
import { programCover, workoutCover } from '../workoutCovers'
import type { WorkoutSplit } from '@/catalog/types'
import {
  addProgram,
  collectionsOf,
  DuplicateProgramError,
  filterPrograms,
  findAddedProgram,
  fitsEquipment,
  formatPrescription,
  requiredEquipment,
  toggleEquipment,
  weeklyPlan,
} from '../readyPrograms'
import { saveWorkout } from '../workouts'
import { expandSchedule } from '../schedule'
import type { FytroData } from '@/types'

const empty = (): Pick<FytroData, 'workouts' | 'exercises' | 'schedule' | 'programs'> => ({ workouts: [], exercises: [], schedule: [], programs: [] })

describe('catalog integrity', () => {
  it('every program references existing exercises, has days and is marked as draft', () => {
    for (const p of PROGRAMS) {
      expect(p.days.length).toBeGreaterThan(0)
      expect(p.contentReviewStatus).toBe('draft')
      for (const d of p.days) for (const e of d.exercises) expect(EXERCISE_BY_ID[e.exerciseId], `${p.id} → ${e.exerciseId}`).toBeDefined()
    }
  })

  it('ids are unique and alternatives point to real exercises', () => {
    expect(new Set(PROGRAMS.map((p) => p.id)).size).toBe(PROGRAMS.length)
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const e of EXERCISES) for (const a of e.alternatives ?? []) expect(EXERCISE_BY_ID[a], `${e.id} → ${a}`).toBeDefined()
  })

  it('never claims a 3D demo that does not exist', () => {
    expect(EXERCISES.every((e) => e.demo3d.availability !== 'available' || !!e.demo3d.modelUrl)).toBe(true)
  })

  it('covers every modality and the gym splits from the spec', () => {
    for (const m of Object.keys(MODALITY_LABEL)) expect(PROGRAMS.some((p) => collectionsOf(p).includes(m as never)), m).toBe(true)
    const splits: WorkoutSplit[] = ['full_body', 'upper_lower', 'abc', 'abcd', 'abcde', 'ppl', 'circuit']
    for (const s of splits) expect(PROGRAMS.some((p) => p.environment === 'gym' && p.split === s), s).toBe(true)
  })

  it('home tab = the 5 "Calistenia em casa" programs, guided and single-session', () => {
    const home = PROGRAMS.filter((p) => p.environment === 'home')
    expect(home.map((p) => p.id).sort()).toEqual(
      ['cal-core-abs', 'cal-full-body-beginner', 'cal-full-body-intermediate', 'cal-legs-glutes', 'cal-upper-body'],
    )
    for (const p of home) {
      expect(p.sessionMode, p.id).toBe('guided')
      expect(p.days, p.id).toHaveLength(1)
    }
  })

  it('a program appears in several collections without duplicating its record', () => {
    const p = PROGRAM_BY_ID['cal-full-body-beginner']
    expect(collectionsOf(p)).toEqual(expect.arrayContaining(['home_workout', 'beginner']))
  })
})

describe('home vs gym separation', () => {
  it('every program belongs to exactly one environment', () => {
    for (const p of PROGRAMS) expect(['home', 'gym'], p.id).toContain(p.environment)
    expect(filterPrograms(PROGRAMS, { environment: 'gym' }).every((p) => p.environment === 'gym')).toBe(true)
    expect(filterPrograms(PROGRAMS, { environment: 'home' }).every((p) => p.environment === 'home')).toBe(true)
  })

  it('home programs never require gym equipment and stay lighter', () => {
    for (const p of PROGRAMS.filter((x) => x.environment === 'home')) {
      expect(requiredEquipment(p).every((e) => HOME_EQUIPMENT.includes(e as never)), p.id).toBe(true)
      expect(p.estimatedMinutesPerSession, p.id).toBeLessThanOrEqual(45)
      expect(p.level, p.id).not.toBe('advanced')
    }
  })

  it('no near-duplicate programs: one full body per level at home, one beginner full body at the gym', () => {
    const homeFb = PROGRAMS.filter((p) => p.environment === 'home' && p.split === 'full_body')
    expect(homeFb.map((p) => p.level).sort()).toEqual(['beginner', 'intermediate'])
    expect(PROGRAMS.filter((p) => p.environment === 'gym' && p.modality === 'beginner')).toHaveLength(1)
    expect(new Set(PROGRAMS.map((p) => p.name)).size).toBe(PROGRAMS.length)
  })

  it('home programs (and copies of them) only use home photos', () => {
    for (const p of PROGRAMS.filter((x) => x.environment === 'home')) expect(programCover(p)?.category.startsWith('home_'), p.id).toBe(true)
    for (const p of PROGRAMS.filter((x) => x.environment === 'gym')) expect(programCover(p)?.category.startsWith('home_'), p.id).toBe(false)
    const res = addProgram(empty(), PROGRAM_BY_ID['cal-legs-glutes'])
    for (const w of res.workouts) expect(workoutCover(w, res.exercises)?.category.startsWith('home_'), w.name).toBe(true)
  })
})

describe('equipment (Treino em Casa)', () => {
  it('"Nenhum equipamento" is exclusive', () => {
    expect(toggleEquipment(['dumbbells'], 'none')).toBe('none')
    expect(toggleEquipment('none', 'dumbbells')).toEqual(['dumbbells'])
    expect(toggleEquipment('none', 'none')).toBeNull()
    expect(toggleEquipment(['dumbbells'], 'dumbbells')).toBeNull()
  })

  it('home programs need no equipment: household objects are optional helpers', () => {
    const list = filterPrograms(PROGRAMS, { equipment: 'none' })
    expect(list).toHaveLength(5)
    for (const p of list) expect(requiredEquipment(p), p.id).toEqual([])
    expect(EXERCISE_BY_ID['cal-bottle-curl'].householdItems?.[0].name).toMatch(/Garrafas/)
  })

  it('gym programs never show up in home equipment filtering', () => {
    expect(fitsEquipment(PROGRAM_BY_ID.gym_hypertrophy_abc, ['dumbbells', 'bench'])).toBe(false)
  })

  it('pull movements at home always have external resistance', () => {
    for (const p of PROGRAMS.filter((x) => x.environment !== 'gym'))
      for (const d of p.days)
        for (const pe of d.exercises) {
          const ex = EXERCISE_BY_ID[pe.exerciseId]
          if (ex.category === 'back' && ex.primaryMuscles.includes('lats')) expect(ex.equipment.length, ex.id).toBeGreaterThan(0)
        }
  })
})

describe('filters', () => {
  it('combines collection, level, frequency, environment, split and search', () => {
    const r = filterPrograms(PROGRAMS, { collection: 'hypertrophy', environment: 'gym', split: 'abcd', frequency: 4 })
    expect(r.map((p) => p.id)).toEqual(['gym_hypertrophy_abcd'])
    expect(filterPrograms(PROGRAMS, { query: 'supino' }).length).toBeGreaterThan(0)
    expect(filterPrograms(PROGRAMS, { query: 'ABCDE' }).map((p) => p.id)).toEqual(['gym_hypertrophy_abcde'])
    expect(filterPrograms(PROGRAMS, { query: 'zzzz' })).toEqual([])
  })

  it('adaptable-level programs match any level; configurable frequency matches each option', () => {
    expect(filterPrograms(PROGRAMS, { level: 'intermediate' }).some((p) => p.id === 'cal-full-body-intermediate')).toBe(true)
    expect(filterPrograms(PROGRAMS, { frequency: 2 }).some((p) => p.id === 'gym_beginner_full_body_3d')).toBe(true)
  })

  it('formats prescriptions', () => {
    expect(formatPrescription({ sets: 3, reps: '8–12' })).toBe('3 × 8–12')
    expect(formatPrescription({ sets: 2, durationSeconds: 30 })).toBe('2 × 30 s')
    expect(formatPrescription({ sets: 1, durationSeconds: 1200 })).toBe('20 min')
  })

  it('weekly plan rotates days when frequency exceeds them', () => {
    const plan = weeklyPlan(PROGRAM_BY_ID.gym_ppl_6d, 6)
    expect(plan).toHaveLength(6)
    expect(plan[0].day.id).toBe(plan[3].day.id)
    expect(plan.map((x) => x.weekday)).toEqual([1, 2, 3, 4, 5, 6])
    // single-session home program repeats the same session on spaced days
    const home = weeklyPlan(PROGRAM_BY_ID['cal-full-body-beginner'], 3)
    expect(new Set(home.map((x) => x.day.id)).size).toBe(1)
    expect(home).toHaveLength(3)
  })
})

describe('adding a program', () => {
  const now = new Date(2026, 10, 18, 9) // Wednesday

  it('creates one workout per day, keeps template reference and does not touch existing workouts', () => {
    const base = empty()
    const mine = saveWorkout({ workouts: base.workouts, exercises: base.exercises }, { name: 'Meu treino', exercises: [{ name: 'Agachamento livre', sets: 3, reps: 10, restSeconds: 60 }] })
    const data = { ...base, workouts: mine.workouts, exercises: mine.exercises }
    const t = PROGRAM_BY_ID.gym_hypertrophy_abc
    const res = addProgram(data, t, {}, now)
    expect(res.workouts).toHaveLength(1 + t.days.length)
    expect(res.workouts[0]).toEqual(mine.workouts[0])
    const copies = res.workouts.filter((w) => w.source?.templateId === t.id)
    expect(copies.map((w) => w.source!.templateVersion)).toEqual([1, 1, 1])
    expect(copies[0].exercises).toHaveLength(t.days[0].exercises.length)
    // shared library: "Agachamento livre" reused, not duplicated
    const home = addProgram({ ...data, workouts: res.workouts, exercises: res.exercises, programs: res.programs }, PROGRAM_BY_ID['cal-full-body-beginner'], {}, now)
    expect(home.exercises.filter((e) => e.name === 'Agachamento livre')).toHaveLength(1)
    expect(res.program.workoutIds).toEqual(copies.map((w) => w.id))
  })

  it('prevents accidental duplicates, allows an explicit second copy', () => {
    const t = PROGRAM_BY_ID.gym_hypertrophy_abc
    const first = addProgram(empty(), t, {}, now)
    const data = { workouts: first.workouts, exercises: first.exercises, schedule: first.schedule, programs: first.programs }
    expect(() => addProgram(data, t, {}, now)).toThrow(DuplicateProgramError)
    const second = addProgram(data, t, { allowDuplicate: true }, now)
    expect(second.workouts.filter((w) => w.source?.templateId === t.id)).toHaveLength(6)
    expect(second.workouts.some((w) => w.name.endsWith('(2)'))).toBe(true)
  })

  it('a program whose copies were all deleted can be added again without duplicate warning', () => {
    const t = PROGRAM_BY_ID['cal-core-abs']
    const first = addProgram(empty(), t, {}, now)
    const data = { workouts: [], exercises: first.exercises, schedule: first.schedule, programs: first.programs }
    expect(findAddedProgram(data, t.id)).toBeUndefined()
    expect(() => addProgram(data, t, {}, now)).not.toThrow()
  })

  it('editing the copy never changes the catalog', () => {
    const t = PROGRAM_BY_ID.gym_hypertrophy_abc
    const snapshot = JSON.stringify(t)
    const res = addProgram(empty(), t, {}, now)
    const w = res.workouts[0]
    saveWorkout({ workouts: res.workouts, exercises: res.exercises }, { name: 'Editado', exercises: [{ name: 'Rosca', sets: 1, reps: 5, restSeconds: 30 }] }, w.id)
    expect(JSON.stringify(t)).toBe(snapshot)
  })

  it('optionally schedules weekly items with the chosen frequency', () => {
    const t = PROGRAM_BY_ID.gym_ppl_6d
    const res = addProgram(empty(), t, { frequency: 6, schedule: { time: '07:00', reminderMinutes: 30 } }, now)
    expect(res.schedule).toHaveLength(6)
    expect(res.program.scheduleItemIds).toHaveLength(6)
    const week = expandSchedule(res.schedule, '2026-11-18', '2026-11-24')
    expect(week).toHaveLength(6)
    expect(week.every((o) => o.start.getHours() === 7)).toBe(true)
    expect(() => addProgram(empty(), t, { frequency: 2 }, now)).toThrow()
  })
})

describe('gym tab organization', () => {
  it('puts every gym program exactly once in the path', async () => {
    const { GYM_PATH, gymPathProgramIds } = await import('@/catalog/gymPath')
    const { PROGRAMS } = await import('@/catalog/programs')
    const ids = gymPathProgramIds()
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(PROGRAMS.filter((p) => p.environment === 'gym').map((p) => p.id).sort())
    expect(GYM_PATH[0].groups[0].programIds).toEqual(['gym_beginner_full_body_3d'])
  })

  it('groups the split programs by days per week', async () => {
    const { GYM_PATH } = await import('@/catalog/gymPath')
    const { PROGRAM_BY_ID } = await import('@/catalog/programs')
    const { frequenciesOf } = await import('../readyPrograms')
    for (const g of GYM_PATH[1].groups) {
      const n = Number(g.title[0])
      for (const id of g.programIds) expect(frequenciesOf(PROGRAM_BY_ID[id]), id).toContain(n)
    }
  })

  it('every gym day says what it trains, and the summary merges equal days', async () => {
    const { PROGRAMS, PROGRAM_BY_ID } = await import('@/catalog/programs')
    const { daySummary, joinLabels } = await import('../readyPrograms')
    for (const p of PROGRAMS.filter((x) => x.environment === 'gym')) for (const d of p.days) expect(d.focus?.trim(), `${p.id} ${d.id}`).toBeTruthy()
    expect(daySummary(PROGRAM_BY_ID.gym_beginner_full_body_3d)).toEqual([{ labels: ['A', 'B', 'C'], focus: 'Corpo inteiro' }])
    expect(daySummary(PROGRAM_BY_ID.gym_hypertrophy_abc).map((d) => d.focus)).toEqual(['Peito e tríceps', 'Costas e bíceps', 'Pernas e ombros'])
    expect(joinLabels(['A', 'B', 'C'])).toBe('A, B e C')
  })
})
