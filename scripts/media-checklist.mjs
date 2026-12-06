// Writes docs/exercise-media-checklist.csv: what to buy, in priority order, and what is already in the app.
import { writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, readExercises, programUsage, readManifest, csvCell } from './media-lib.mjs'

const terms = JSON.parse(readFileSync(join(ROOT, 'scripts/media-search-terms.json'), 'utf8'))
const notes = JSON.parse(readFileSync(join(ROOT, 'scripts/media-purchase-notes.json'), 'utf8'))
const usage = programUsage()
const manifest = readManifest()
const rows = readExercises()
  .map((e) => ({ ...e, term: terms[e.id] ?? '', programs: usage[e.id] ?? 0, ref: notes[e.id]?.ref ?? '', note: notes[e.id]?.note ?? '', status: manifest[e.id] ? (manifest[e.id].reviewStatus === 'reviewed' ? 'revisado' : 'importado') : 'falta' }))
  // "Em casa" first (current priority), then by how many programs use the exercise
  .sort((a, b) => (a.tab === b.tab ? 0 : a.tab === 'casa' ? -1 : 1) || b.programs - a.programs || a.id.localeCompare(b.id))

const missingTerm = rows.filter((r) => !r.term).map((r) => r.id)
if (missingTerm.length) console.warn('Sem termo de busca:', missingTerm.join(', '))

const out = ['exerciseId,aba,nome,buscar_no_fornecedor,pagina_encontrada,observacao,programas_que_usam,status']
  .concat(rows.map((r) => [r.id, r.tab, r.name, r.term, r.ref, r.note, r.programs, r.status].map(csvCell).join(',')))
  .join('\n')
writeFileSync(join(ROOT, 'docs/exercise-media-checklist.csv'), out + '\n')
const done = rows.filter((r) => r.status !== 'falta').length
console.log(`docs/exercise-media-checklist.csv: ${rows.length} exercícios, ${done} com vídeo, ${rows.length - done} faltando.`)
const casa = rows.filter((r) => r.tab === 'casa')
console.log(`Em casa (calistenia): ${casa.filter((r) => r.status !== 'falta').length} de ${casa.length} com vídeo.`)
