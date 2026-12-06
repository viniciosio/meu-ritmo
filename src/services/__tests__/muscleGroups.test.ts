import { describe, expect, it } from 'vitest'
import { PROGRAM_BY_ID, PROGRAMS } from '@/catalog/programs'
import { BODY_GROUPS, HOME_PROGRAM_FOR_GROUP, dayTrainsGroup, daysForGroup, exercisesForGroup } from '../muscleGroups'

const gym = PROGRAMS.filter((p) => p.environment === 'gym')
const names = (g: Parameters<typeof daysForGroup>[1]) => daysForGroup(gym, g).map((d) => `${d.program.id}:${d.day.id}`)

describe('gym by body part', () => {
  it('every group has program days and exercises (abdômen: days that end with core)', () => {
    for (const g of BODY_GROUPS) {
      expect(daysForGroup(gym, g.id).length, g.id).toBeGreaterThan(0)
      expect(exercisesForGroup(gym, g.id).length, g.id).toBeGreaterThan(2)
      expect(PROGRAM_BY_ID[HOME_PROGRAM_FOR_GROUP[g.id]], g.id).toBeDefined()
    }
  })

  it('chest day, back day and leg day land in the right group, the most focused first', () => {
    expect(names('peito')[0]).toMatch(/gym_hypertrophy_abcde?:a/)
    expect(names('peito')).toContain('gym_hypertrophy_abc:a')
    expect(names('costas')).toContain('gym_hypertrophy_abc:b')
    expect(names('pernas')).toContain('gym_hypertrophy_abc:c')
    expect(names('pernas')).not.toContain('gym_hypertrophy_abc:a')
    expect(names('bracos')[0]).toBe('gym_hypertrophy_abcde:e')
  })

  it('full-body days are not listed as a group day', () => {
    const fb = PROGRAM_BY_ID.gym_beginner_full_body_3d
    for (const g of BODY_GROUPS) for (const d of fb.days) expect(dayTrainsGroup(d, g.id), `${g.id} ${d.id}`).toBe(false)
  })
})
