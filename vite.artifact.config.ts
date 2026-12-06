// Single-file build (all JS/CSS/fonts inlined) used to publish FYTRO as a Claude Artifact.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, mergeConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import base from './vite.config'

/**
 * The artifact is one HTML file with no server for `public/`, so exercise photos and video posters
 * from the media manifest are inlined as data URIs. Videos are too heavy: they stay out of the preview.
 */
function inlineExerciseStills(): Plugin {
  const mime = (f: string) => (f.endsWith('.mp4') ? 'video/mp4' : f.endsWith('.webp') ? 'image/webp' : f.endsWith('.png') ? 'image/png' : 'image/jpeg')
  const inline = (p: string, maxBytes = Infinity) => {
    const file = join(process.cwd(), 'public', p)
    if (!existsSync(file)) return p
    const data = readFileSync(file)
    return data.length <= maxBytes ? `data:${mime(p)};base64,${data.toString('base64')}` : p
  }
  return {
    name: 'inline-exercise-stills',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('exercise-media.json')) return null
      const manifest = JSON.parse(code) as Record<string, { kind: string; src: string; poster?: string; provider: string; photo?: { src: string } }>
      for (const m of Object.values(manifest)) {
        if (m.kind === 'photo') m.src = inline(m.src)
        // our own animations are ~30 KB each, so they fit; purchased videos stay out
        if (m.kind === 'video' && m.provider.startsWith('Meu Ritmo')) m.src = inline(m.src, 150_000)
        if (m.poster) m.poster = inline(m.poster)
        if (m.photo) m.photo.src = inline(m.photo.src)
      }
      return { code: JSON.stringify(manifest), map: null }
    },
  }
}

export default mergeConfig(
  base,
  defineConfig({
    plugins: [inlineExerciseStills(), viteSingleFile()],
    define: { 'import.meta.env.VITE_ROUTER': JSON.stringify('memory') },
    build: { outDir: 'dist-artifact', assetsInlineLimit: 100_000_000 },
  }),
)
