// Renders our own exercise animations (scripts/anim/exercises.js) to looping MP4 clips + a mapping.csv
// ready for `npm run media:import -- media-inbox/anim`.
//   node scripts/anim/render.mjs                  → every exercise
//   node scripts/anim/render.mjs leg_curl,hip_thrust
//   node scripts/anim/render.mjs --preview leg_curl  → contact sheet PNG (6 frames) to check the poses
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = join(ROOT, 'media-inbox/anim')
const args = process.argv.slice(2)
const preview = args.includes('--preview')
const only = args.filter((a) => !a.startsWith('--')).join(',').split(',').filter(Boolean)

const { EXERCISES, ALIASES = {} } = await import(join(ROOT, 'scripts/anim/exercises.js'))
const ids = only.length ? only : Object.keys(EXERCISES)
for (const id of ids) if (!EXERCISES[id]) throw new Error('Exercício sem animação: ' + id)

const FILES = {
  '/three/three.module.js': join(ROOT, 'node_modules/three/build/three.module.js'),
  '/three/three.core.js': join(ROOT, 'node_modules/three/build/three.core.js'),
  '/rig.js': join(ROOT, 'scripts/anim/rig.js'),
  '/scene.js': join(ROOT, 'scripts/anim/scene.js'),
  '/exercises.js': join(ROOT, 'scripts/anim/exercises.js'),
  '/exercises-more.js': join(ROOT, 'scripts/anim/exercises-more.js'),
  '/exercises-extra.js': join(ROOT, 'scripts/anim/exercises-extra.js'),
  '/poses.js': join(ROOT, 'scripts/anim/poses.js'),
}
const HTML = `<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three/three.module.js"}}</script>
<script type="module">import '/scene.js'; window.ready = true</script></head><body></body></html>`

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 640, height: 640 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.route('http://anim.local/**', (route) => {
  const path = new URL(route.request().url()).pathname
  if (path === '/') return route.fulfill({ contentType: 'text/html', body: HTML })
  const file = FILES[path]
  if (!file) return route.fulfill({ status: 404, body: 'not found' })
  return route.fulfill({ contentType: 'text/javascript', body: readFileSync(file) })
})
await page.goto('http://anim.local/')
await page.waitForFunction(() => window.ready === true)

mkdirSync(OUT, { recursive: true })
const rows = []
for (const id of ids) {
  const { duration, fps } = await page.evaluate((id) => window.setup(id, 640), id)
  if (errors.length) throw new Error(errors.join('\n'))
  const frames = preview ? 6 : Math.round(duration * fps)
  const dir = join(OUT, 'frames', id)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  for (let i = 0; i < frames; i++) {
    const url = await page.evaluate((t) => {
      window.draw(t)
      return document.querySelector('canvas').toDataURL('image/png')
    }, (i / frames) * duration)
    writeFileSync(join(dir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'))
  }
  if (preview) {
    const sheet = join(OUT, `preview-${id}.png`)
    execFileSync('montage', [join(dir, 'f*.png'), '-tile', '6x', '-geometry', '320x320+2+2', '-background', '#000', sheet])
    console.log('prévia:', sheet)
    continue
  }
  const mp4 = join(OUT, `${id}.mp4`)
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', join(dir, 'f%04d.png'), '-vf', 'scale=640:640:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'slow', '-movflags', '+faststart', mp4])
  rmSync(dir, { recursive: true, force: true })
  for (const target of [id, ...(ALIASES[id] ?? [])]) rows.push(`${target},${id}.mp4,Meu Ritmo (animação própria),Própria — gerada por código,scripts/anim/exercises.js#${id}`)
  console.log(`✓ ${id}  ${duration.toFixed(1)} s  ${frames} quadros`)
}
await browser.close()
if (errors.length) throw new Error(errors.join('\n'))

if (!preview) {
  const csv = join(OUT, 'mapping.csv')
  const head = 'exerciseId,file,provider,license,providerRef'
  const old = existsSync(csv) ? readFileSync(csv, 'utf8').trim().split('\n').slice(1) : []
  const done = new Set(rows.map((r) => r.split(',')[0]))
  writeFileSync(csv, [head, ...old.filter((r) => !done.has(r.split(',')[0])), ...rows].join('\n') + '\n')
  console.log(`\n${rows.length} animações em ${OUT}. Importe com: npm run media:import -- media-inbox/anim`)
}
