// Imports licensed execution videos/GIFs into the app.
//
//   npm run media:import -- <pasta>        (default: media-inbox)
//
// <pasta>/mapping.csv columns: exerciseId,file,provider,license[,providerRef][,reviewed][,note]
// Photos (.jpg/.png/.webp) are accepted too: a video imported for the same exercise takes the main place and the
// photo stays as a reference still (`photo`) under it.
// Files are converted with ffmpeg: GIF -> MP4 (H.264, silent, small), poster JPG from the middle frame.
// Output: public/exercise-media/<exerciseId>.mp4 (+ .jpg) and src/catalog/exercise-media.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, statSync } from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { ROOT, readExercises, parseCsv, MANIFEST, readManifest } from './media-lib.mjs'

const inbox = resolve(process.argv[2] ?? join(ROOT, 'media-inbox'))
const outDir = join(ROOT, 'public/exercise-media')
const mappingPath = join(inbox, 'mapping.csv')
if (!existsSync(mappingPath)) {
  console.error(`Não achei ${mappingPath}. Veja docs/08-VIDEOS-DE-EXECUCAO.md.`)
  process.exit(1)
}

const hasFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true } catch { return false } })()
const ids = new Set(readExercises().map((e) => e.id))
const rows = parseCsv(readFileSync(mappingPath, 'utf8'))
const manifest = readManifest()
const errors = []
mkdirSync(outDir, { recursive: true })

/** The photo part of a manifest entry, kept when a clip replaces it. */
function photoOf(m) {
  const { src, provider, license, providerRef, note, aspect } = m
  return { src, provider, license, ...(providerRef ? { providerRef } : {}), ...(note ? { note } : {}), ...(aspect ? { aspect } : {}) }
}

function probe(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file]).toString()
  const j = JSON.parse(out)
  return { w: j.streams[0].width, h: j.streams[0].height, duration: Number(j.format.duration) || 0 }
}

for (const [i, r] of rows.entries()) {
  const line = i + 2
  const { exerciseId: id, file, provider, license } = r
  if (!ids.has(id)) { errors.push(`linha ${line}: exercício "${id}" não existe no catálogo`); continue }
  if (!file || !provider || !license) { errors.push(`linha ${line}: preencha file, provider e license`); continue }
  const src = join(inbox, file)
  if (!existsSync(src)) { errors.push(`linha ${line}: arquivo não encontrado: ${file}`); continue }
  const ext = extname(file).toLowerCase()
  const isPhoto = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext)
  if (!isPhoto && !['.mp4', '.webm', '.mov', '.gif'].includes(ext)) { errors.push(`linha ${line}: formato não suportado (${ext})`); continue }

  let entry
  if (isPhoto) {
    const hasClip = manifest[id] && manifest[id].kind !== 'photo'
    const webp = join(outDir, `${id}.webp`)
    if (hasFfmpeg) {
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-vf', "scale='min(900,iw)':-2", '-quality', '78', webp])
    } else copyFileSync(src, webp)
    const { w, h } = hasFfmpeg ? probe(webp) : { w: 4, h: 3 }
    entry = { kind: 'photo', src: `/exercise-media/${id}.webp`, aspect: +(w / h).toFixed(4) }
    console.log(`✓ ${id}  foto ${w}×${h}  ${(statSync(webp).size / 1024).toFixed(0)} KB${hasClip ? ' (guardada como foto de referência do vídeo)' : ''}`)
    if (hasClip) {
      manifest[id].photo = photoOf({ ...entry, provider, license, ...(r.providerRef ? { providerRef: r.providerRef } : {}), ...(r.note ? { note: r.note } : {}) })
      continue
    }
  } else if (hasFfmpeg) {
    const mp4 = join(outDir, `${id}.mp4`)
    const jpg = join(outDir, `${id}.jpg`)
    // Even dimensions, max 720px tall, H.264 baseline-friendly, no audio, fast start for streaming.
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-an', '-vf', "scale='trunc(min(iw,720*iw/ih)/2)*2':'trunc(min(ih,720)/2)*2',fps=30", '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', mp4])
    const { w, h, duration } = probe(mp4)
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(Math.max(0, duration / 2)), '-i', mp4, '-frames:v', '1', '-q:v', '4', jpg])
    entry = { kind: 'video', src: `/exercise-media/${id}.mp4`, poster: `/exercise-media/${id}.jpg`, aspect: +(w / h).toFixed(4) }
    console.log(`✓ ${id}  ${w}×${h}  ${(statSync(mp4).size / 1024).toFixed(0)} KB`)
  } else {
    if (ext === '.mov') { errors.push(`linha ${line}: .mov precisa do ffmpeg instalado`); continue }
    const name = `${id}${ext}`
    copyFileSync(src, join(outDir, name))
    entry = { kind: ext === '.gif' ? 'gif' : 'video', src: `/exercise-media/${name}` }
    console.log(`✓ ${id}  (copiado sem conversão — instale o ffmpeg para vídeos menores)`)
  }
  // An animation or video does not throw away the real photo: it stays as a reference still under the clip.
  const prev = manifest[id]
  const keptPhoto = entry.kind === 'photo' ? undefined : prev?.kind === 'photo' ? photoOf(prev) : prev?.photo
  manifest[id] = {
    ...entry,
    ...(keptPhoto ? { photo: keptPhoto } : {}),
    provider,
    license,
    ...(r.providerRef ? { providerRef: r.providerRef } : {}),
    ...(r.note ? { note: r.note } : {}),
    reviewStatus: /^(sim|yes|true|1|revisado|reviewed)$/i.test(r.reviewed ?? '') ? 'reviewed' : 'draft',
  }
}

const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]))
writeFileSync(MANIFEST, JSON.stringify(sorted, null, 2) + '\n')
console.log(`\n${Object.keys(sorted).length} exercícios com vídeo ou foto no app.`)
if (errors.length) {
  console.error('\nProblemas:\n- ' + errors.join('\n- '))
  process.exitCode = 1
}
