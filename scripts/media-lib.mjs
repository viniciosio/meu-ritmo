// Shared helpers for the exercise media scripts (plain Node, no TS import needed).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

const CAL_DIR = join(ROOT, 'src/catalog/calisthenics')
const calJson = (f) => JSON.parse(readFileSync(join(CAL_DIR, f), 'utf8'))

/**
 * [{ id, name, tab }] — gym library (src/catalog/exercises.ts) and "Calistenia em casa"
 * (src/catalog/calisthenics/exercises.json, ids prefixed with `cal-` like in the app).
 */
export function readExercises() {
  const src = readFileSync(join(ROOT, 'src/catalog/exercises.ts'), 'utf8')
  const gym = [...src.matchAll(/ex\('([a-z0-9_]+)', '([^']+)'/g)].map((m) => ({ id: m[1], name: m[2], tab: 'academia' }))
  const cal = calJson('exercises.json').exercises.map((e) => ({ id: 'cal-' + e.id, name: e.name, tab: 'casa' }))
  return [...cal, ...gym]
}

/** exerciseId -> number of catalog programs that use it */
export function programUsage() {
  const src = readFileSync(join(ROOT, 'src/catalog/programs.ts'), 'utf8')
  const blocks = src.split(/\n  \{\n    id: '/).slice(1)
  const usage = {}
  for (const b of blocks) {
    const ids = new Set([...b.matchAll(/px\('([a-z0-9_]+)'/g)].map((m) => m[1]))
    for (const id of ids) usage[id] = (usage[id] ?? 0) + 1
  }
  for (const p of calJson('programs.json').programs) {
    for (const id of new Set(p.exerciseList.map((x) => 'cal-' + x.exerciseId))) usage[id] = (usage[id] ?? 0) + 1
  }
  return usage
}

export const MANIFEST = join(ROOT, 'src/catalog/exercise-media.json')
export const readManifest = () => JSON.parse(readFileSync(MANIFEST, 'utf8'))

/** Minimal CSV parser (quotes supported), returns array of objects keyed by header. */
export function parseCsv(text) {
  const rows = []
  let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',' || c === ';') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some((x) => x.trim())) rows.push(row)
      row = []
    } else cell += c
  }
  row.push(cell)
  if (row.some((x) => x.trim())) rows.push(row)
  const [head, ...body] = rows
  const keys = head.map((h) => h.trim())
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])))
}

export const csvCell = (v) => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
