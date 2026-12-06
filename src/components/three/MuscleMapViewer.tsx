import { lazy, Suspense, useState } from 'react'
import { Box, RotateCcw, RotateCw } from 'lucide-react'
import { Button, Spinner } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MUSCLE_LABEL } from '@/catalog/labels'
import type { MuscleId } from '@/catalog/types'
import { hasWebGL } from './webgl'
import { ThreeErrorBoundary } from './ThreeErrorBoundary'
import { PRESET_AZIMUTH, type ViewPreset } from './mannequin'

const MuscleMap3D = lazy(() => import('./MuscleMap3D'))

const SWATCH = { primary: '#C5F03C', secondary: '#7E9A2A' }
const VIEWS: { id: ViewPreset; label: string }[] = [
  { id: 'front', label: 'Frente' },
  { id: 'side', label: 'Lado' },
  { id: 'back', label: 'Costas' },
]

function Legend({ primary, secondary }: { primary: MuscleId[]; secondary: MuscleId[] }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex items-start gap-2">
        <dt className="flex shrink-0 items-center gap-2 text-fg-2">
          <span className="size-3 rounded-full" style={{ background: SWATCH.primary }} aria-hidden="true" />
          Principais:
        </dt>
        <dd className="text-fg">{primary.map((m) => MUSCLE_LABEL[m]).join(', ') || '—'}</dd>
      </div>
      <div className="flex items-start gap-2">
        <dt className="flex shrink-0 items-center gap-2 text-fg-2">
          <span className="size-3 rounded-full border border-dashed border-fg-muted" style={{ background: SWATCH.secondary }} aria-hidden="true" />
          Auxiliares:
        </dt>
        <dd className="text-fg">{secondary.map((m) => MUSCLE_LABEL[m]).join(', ') || '—'}</dd>
      </div>
    </dl>
  )
}

/**
 * Muscle map: loads the 3D chunk only when the user asks for it. All information is also in the
 * text legend, and every interaction has an HTML button (keyboard-accessible).
 */
export function MuscleMapViewer({ primary, secondary, exerciseName, compact = false }: { primary: MuscleId[]; secondary: MuscleId[]; exerciseName: string; compact?: boolean }) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [requested, setRequested] = useState(false)
  const [ready, setReady] = useState(false)
  const [azimuth, setAzimuth] = useState(PRESET_AZIMUTH.front)
  const [autoRotate, setAutoRotate] = useState(false)
  const webgl = hasWebGL()
  const view = (Object.keys(PRESET_AZIMUTH) as ViewPreset[]).find((k) => Math.abs(PRESET_AZIMUTH[k] - azimuth) < 0.01)
  const description = `Mapa muscular 3D de ${exerciseName}. Principais: ${primary.map((m) => MUSCLE_LABEL[m]).join(', ')}. Auxiliares: ${secondary.map((m) => MUSCLE_LABEL[m]).join(', ') || 'nenhum'}.`

  const fallback = (msg: string) => (
    <div className="grid h-full place-items-center p-6 text-center text-sm text-fg-2">
      <p>{msg}</p>
    </div>
  )

  // Next to an animation the muscles are already listed: just offer the 3D, without an empty panel.
  if (compact && !requested) {
    if (!webgl) return null
    return (
      <Button variant="secondary" size="sm" leftIcon={<Box className="size-4" />} onClick={() => setRequested(true)}>
        Ver mapa muscular 3D
      </Button>
    )
  }

  return (
    <section aria-label="Mapa muscular" className="space-y-4">
      <div
        role="img"
        aria-label={description}
        className="relative h-[340px] overflow-hidden rounded-xl border border-line bg-bg-2 sm:h-[400px]"
      >
        {!webgl ? (
          fallback('Seu dispositivo não suporta visualização 3D. Os músculos trabalhados estão listados abaixo.')
        ) : !requested ? (
          <div className="grid h-full place-items-center p-6 text-center">
            <div className="space-y-3">
              <Box className="mx-auto size-8 text-fg-muted" strokeWidth={1.5} aria-hidden="true" />
              <p className="max-w-xs text-sm text-fg-2">Veja em 3D os músculos que este exercício trabalha</p>
              <Button onClick={() => setRequested(true)}>Ver mapa muscular 3D</Button>
            </div>
          </div>
        ) : (
          <ThreeErrorBoundary fallback={fallback('Não foi possível iniciar o 3D neste dispositivo. Os músculos trabalhados estão listados abaixo.')}>
            <Suspense fallback={<div className="grid h-full place-items-center"><Spinner label="Carregando 3D" /></div>}>
              <MuscleMap3D primary={primary} secondary={secondary} azimuth={azimuth} autoRotate={autoRotate} reducedMotion={reducedMotion} onReady={() => setReady(true)} />
            </Suspense>
            {ready && <span className="sr-only" role="status">Mapa muscular 3D carregado</span>}
          </ThreeErrorBoundary>
        )}
      </div>

      {webgl && requested && (
        <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Controles do 3D">
          <div className="inline-flex rounded-lg border border-line bg-bg-2 p-1" role="group" aria-label="Ângulo da câmera">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                onClick={() => {
                  setAutoRotate(false)
                  setAzimuth(PRESET_AZIMUTH[v.id])
                }}
                className={cn(
                  'h-9 rounded-md px-3 text-[13px] font-medium transition-colors',
                  view === v.id ? 'bg-primary text-on-primary' : 'text-fg-2 hover:bg-card-hover hover:text-fg',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" iconOnly aria-label="Girar 45° para a esquerda" onClick={() => (setAutoRotate(false), setAzimuth((a) => a - Math.PI / 4))}>
            <RotateCcw className="size-4" />
          </Button>
          <Button variant="secondary" size="sm" iconOnly aria-label="Girar 45° para a direita" onClick={() => (setAutoRotate(false), setAzimuth((a) => a + Math.PI / 4))}>
            <RotateCw className="size-4" />
          </Button>
          {!reducedMotion && (
            <Button variant="ghost" size="sm" aria-pressed={autoRotate} onClick={() => setAutoRotate((v) => !v)}>
              {autoRotate ? 'Parar rotação' : 'Girar automaticamente'}
            </Button>
          )}
          <span className="text-xs text-fg-muted">Arraste para girar, use a roda ou pinça para zoom</span>
        </div>
      )}

      <Legend primary={primary} secondary={secondary} />
      <p className="text-xs text-fg-muted">Destaque didático: indica os músculos associados ao exercício, não mede a ativação muscular.</p>
    </section>
  )
}
