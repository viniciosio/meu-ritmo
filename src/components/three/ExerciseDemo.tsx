import { lazy, Suspense, useCallback, useState } from 'react'
import { Pause, Play, RotateCcw, Video } from 'lucide-react'
import { Button, Spinner } from '@/components/ui'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { Exercise3DAsset } from '@/catalog/types'
import { hasWebGL } from './webgl'
import { ThreeErrorBoundary } from './ThreeErrorBoundary'
import type { DemoState } from './ExerciseDemoViewer'

const ExerciseDemoViewer = lazy(() => import('./ExerciseDemoViewer'))

/** Whether a real, validated demo can be shown. */
export function demoAvailable(asset?: Exercise3DAsset): asset is Exercise3DAsset & { modelUrl: string; clipName: string } {
  return !!asset && asset.availability === 'available' && !!asset.modelUrl && !!asset.clipName
}

/**
 * Execution demo section. Without a validated asset it says so plainly ("Demonstração 3D indisponível")
 * — the written instructions remain the reference.
 */
export function ExerciseDemo({ asset, exerciseName }: { asset?: Exercise3DAsset; exerciseName: string }) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [requested, setRequested] = useState(false)
  const [state, setState] = useState<DemoState>({ playing: !reducedMotion, speed: 1, restartToken: 0 })
  const [missing, setMissing] = useState<string[] | null>(null)
  const onClipMissing = useCallback((names: string[]) => setMissing(names), [])

  if (!demoAvailable(asset)) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-line bg-bg-2 p-4" role="note">
        <Video className="mt-0.5 size-5 shrink-0 text-fg-muted" strokeWidth={1.5} aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-fg">Demonstração 3D indisponível</p>
          <p className="mt-0.5 text-[13px] text-fg-2">
            Ainda não temos uma animação revisada deste exercício. Siga as instruções em texto; preferimos não mostrar um movimento genérico como se fosse a execução correta.
          </p>
        </div>
      </div>
    )
  }

  if (!hasWebGL()) return <p className="text-sm text-fg-2">Seu dispositivo não suporta a demonstração 3D.</p>

  return (
    <section aria-label={`Demonstração 3D de ${exerciseName}`} className="space-y-3">
      <div className="relative h-[340px] overflow-hidden rounded-xl border border-line bg-bg-2" role="img" aria-label={`Animação 3D da execução de ${exerciseName}`}>
        {!requested ? (
          <div className="grid h-full place-items-center">
            <Button onClick={() => setRequested(true)} leftIcon={<Play className="size-4" />}>
              Ver demonstração 3D
            </Button>
          </div>
        ) : missing ? (
          <p role="alert" className="grid h-full place-items-center p-6 text-center text-sm text-fg-2">
            A animação “{asset.clipName}” não existe neste modelo{missing.length ? ` (disponíveis: ${missing.join(', ')})` : ''}. Demonstração desativada.
          </p>
        ) : (
          <ThreeErrorBoundary fallback={<p className="grid h-full place-items-center p-6 text-sm text-fg-2">Não foi possível carregar a demonstração.</p>}>
            <Suspense fallback={<div className="grid h-full place-items-center"><Spinner label="Carregando demonstração" /></div>}>
              <ExerciseDemoViewer modelUrl={asset.modelUrl} clipName={asset.clipName} state={state} onClipMissing={onClipMissing} />
            </Suspense>
          </ThreeErrorBoundary>
        )}
      </div>
      {requested && !missing && (
        <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Controles da demonstração">
          <Button variant="secondary" size="sm" leftIcon={state.playing ? <Pause className="size-4" /> : <Play className="size-4" />} onClick={() => setState((s) => ({ ...s, playing: !s.playing }))}>
            {state.playing ? 'Pausar' : 'Reproduzir'}
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<RotateCcw className="size-4" />} onClick={() => setState((s) => ({ ...s, restartToken: s.restartToken + 1, playing: true }))}>
            Reiniciar
          </Button>
          <label className="flex items-center gap-2 text-[13px] text-fg-2">
            Velocidade
            <select
              className="h-9 rounded-md border border-line-strong bg-bg-2 px-2 text-fg"
              value={state.speed}
              onChange={(e) => setState((s) => ({ ...s, speed: Number(e.target.value) }))}
            >
              <option value={0.5}>0,5×</option>
              <option value={0.75}>0,75×</option>
              <option value={1}>1×</option>
            </select>
          </label>
        </div>
      )}
    </section>
  )
}
