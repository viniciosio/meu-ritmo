import { describe, expect, it } from 'vitest'
import { fromKg, toKg, formatWeight } from '@/lib/units'
import { buildDemoData, hasDemoData, removeDemoData } from '../demo'
import { createBackup, parseBackup } from '../backup'
import { saveWorkout, duplicateWorkout } from '../workouts'
import { createDefaultUser } from '@/store/FytroStore'

describe('units', () => {
  it('round-trips kg/lb', () => {
    expect(toKg(fromKg(100, 'lb'), 'lb')).toBeCloseTo(100)
    expect(formatWeight(100, 'lb')).toBe('220,5 lb')
    expect(formatWeight(undefined, 'kg')).toBe('—')
  })
})

describe('demo data', () => {
  it('is fully flagged and removable', () => {
    const demo = buildDemoData(new Date(2026, 10, 18))
    expect(hasDemoData(demo)).toBe(true)
    const own = { ...demo, goals: [...demo.goals, { ...demo.goals[0], id: 'mine', demo: undefined }] }
    const cleaned = removeDemoData(own)
    expect(hasDemoData(cleaned)).toBe(false)
    expect(cleaned.goals.map((g) => g.id)).toEqual(['mine'])
  })
})

describe('backup', () => {
  it('exports and re-imports a valid dataset', () => {
    const data = { user: createDefaultUser(), ...buildDemoData() }
    const parsed = parseBackup(JSON.stringify(createBackup(data)))
    expect(parsed.workouts).toHaveLength(data.workouts.length)
  })
  it('rejects invalid files with a clear message', () => {
    expect(() => parseBackup('not json')).toThrow('JSON válido')
    expect(() => parseBackup(JSON.stringify({ app: 'other' }))).toThrow('inválido')
  })
})

describe('workouts', () => {
  it('reuses library exercises by name (case-insensitive) and keeps order', () => {
    const first = saveWorkout({ workouts: [], exercises: [] }, {
      name: 'A',
      exercises: [
        { name: 'Supino', sets: 3, reps: '10', restSeconds: 60 },
        { name: 'Remada', sets: 3, reps: '8-12', restSeconds: 60 },
      ],
    })
    expect(first.exercises).toHaveLength(2)
    expect(first.workout.exercises[0].plannedReps).toBe(10)
    expect(first.workout.exercises[1].plannedReps).toBe('8-12')
    const second = saveWorkout(first, { name: 'B', exercises: [{ name: ' supino ', sets: 4, reps: 6, restSeconds: 90 }] })
    expect(second.exercises).toHaveLength(2)
    const dup = duplicateWorkout(second.workouts, first.workout.id)
    expect(dup.workout.name).toBe('A (cópia)')
    expect(dup.workout.exercises[0].id).not.toBe(first.workout.exercises[0].id)
  })
})
