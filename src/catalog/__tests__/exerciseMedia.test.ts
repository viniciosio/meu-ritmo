import { describe, expect, it } from 'vitest'
import { EXERCISE_MEDIA } from '../exerciseMedia'
import { EXERCISE_BY_ID } from '../exercises'
import { PROGRAMS } from '../programs'
import terms from '../../../scripts/media-search-terms.json'

describe('exercise media manifest', () => {
  it('only lists catalog exercises, local licensed files, with provider and license', () => {
    for (const [id, m] of Object.entries(EXERCISE_MEDIA)) {
      expect(EXERCISE_BY_ID[id], id).toBeDefined()
      expect(m.src, id).toMatch(/^\/exercise-media\/[a-z0-9_-]+\.(mp4|webm|gif|webp)$/)
      if (m.poster) expect(m.poster, id).toMatch(/^\/exercise-media\//)
      expect(m.provider.trim(), id).not.toBe('')
      expect(m.license.trim(), id).not.toBe('')
      expect(['draft', 'reviewed']).toContain(m.reviewStatus)
      expect(['video', 'gif', 'photo']).toContain(m.kind)
    }
  })

  it('every exercise (gym and Calistenia em casa) has a search term for the purchase list', () => {
    const t = terms as Record<string, string>
    const missing = Object.keys(EXERCISE_BY_ID).filter((id) => !t[id]?.trim())
    expect(missing).toEqual([])
  })

  it('every exercise used in a program has a video or a photo (no student left without a demonstration)', () => {
    const used = new Set(PROGRAMS.flatMap((p) => p.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))))
    expect([...used].filter((id) => !EXERCISE_MEDIA[id])).toEqual([])
  })

  it('substitutions shown in the exercise sheet also have a demonstration', () => {
    const alts = new Set(Object.values(EXERCISE_BY_ID).flatMap((e) => e.alternatives ?? []))
    expect([...alts].filter((id) => !EXERCISE_MEDIA[id])).toEqual([])
  })

  it('a clip keeps the real photo it replaced as a reference', () => {
    for (const [id, m] of Object.entries(EXERCISE_MEDIA)) {
      if (!m.photo) continue
      expect(m.kind, id).not.toBe('photo')
      expect(m.photo.src, id).toMatch(/^\/exercise-media\/[a-z0-9_-]+\.webp$/)
      expect(m.photo.provider.trim(), id).not.toBe('')
      expect(m.photo.license.trim(), id).not.toBe('')
    }
  })

  it('our own code-generated animations stay draft until a professional reviews them', () => {
    const own = Object.entries(EXERCISE_MEDIA).filter(([, m]) => m.provider.startsWith('Meu Ritmo'))
    expect(own.length).toBeGreaterThanOrEqual(90)
    for (const [id, m] of own) {
      expect(m.kind, id).toBe('video')
      expect(m.reviewStatus, id).toBe('draft')
      expect(m.providerRef, id).toMatch(/^scripts\/anim\/exercises\.js#/)
    }
  })
})
