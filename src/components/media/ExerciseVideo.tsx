import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Video } from 'lucide-react'
import { Button, Spinner } from '@/components/ui'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MUSCLE_LABEL } from '@/catalog/labels'
import type { MuscleId } from '@/catalog/types'
import type { ExerciseMedia } from '@/catalog/exerciseMedia'

/** Resolve a manifest path against the app base (web, artifact or Capacitor). */
export function mediaUrl(src: string): string {
  if (/^(blob:|data:|https?:)/.test(src)) return src
  const base = import.meta.env.BASE_URL || '/'
  return base.replace(/\/$/, '') + '/' + src.replace(/^\//, '')
}

const SPEEDS = [0.5, 0.75, 1] as const

/**
 * iOS Safari only autoplays inline videos that are muted as an attribute (React sets just the property)
 * and never preloads data before play(). Set both before asking it to play.
 */
export function primeInline(v: HTMLVideoElement) {
  v.muted = true
  v.defaultMuted = true
  v.setAttribute('muted', '')
  v.setAttribute('playsinline', '')
}

/** play() that reports a refusal instead of throwing (old browsers and jsdom return nothing). */
export function tryPlay(v: HTMLVideoElement, onRefused: () => void) {
  try {
    const p = v.play() as Promise<void> | undefined
    p?.catch(onRefused)
  } catch {
    onRefused()
  }
}

interface Props {
  media?: ExerciseMedia
  exerciseName: string
  primary: MuscleId[]
  secondary: MuscleId[]
}

/**
 * Execution video the user can follow: loops silently, can be paused, slowed down and restarted.
 * Starts paused when the person prefers reduced motion. GIFs can only be shown or hidden.
 */
export function ExerciseVideo({ media, exerciseName, primary, secondary }: Props) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const ref = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [playing, setPlaying] = useState(!reducedMotion)
  const [speed, setSpeed] = useState<number>(1)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.playbackRate = speed
  }, [speed, status])

  // Ask to play right away: iOS loads nothing until play(), so waiting for data would never end.
  // If the browser refuses (Low Power Mode, autoplay off), the tap overlay below starts it.
  useEffect(() => {
    const v = ref.current
    if (!v || status === 'error') return
    primeInline(v)
    if (playing) tryPlay(v, () => setPlaying(false))
    else v.pause()
  }, [playing, status])

  if (!media) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-line bg-bg-2 p-4" role="note">
        <Video className="mt-0.5 size-5 shrink-0 text-fg-muted" strokeWidth={1.5} aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-fg">Vídeo de execução indisponível</p>
          <p className="mt-0.5 text-[13px] text-fg-2">Ainda não temos um vídeo licenciado deste exercício. Siga as instruções em texto.</p>
        </div>
      </div>
    )
  }

  if (media.kind === 'photo') {
    return (
      <section aria-label={`Foto de execução: ${exerciseName}`} className="space-y-3">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,300px)_1fr]">
          <img
            src={mediaUrl(media.src)}
            alt={`Execução de ${exerciseName}`}
            className="max-h-[60vh] w-full rounded-xl border border-line bg-bg-2 object-cover"
            style={{ aspectRatio: String(media.aspect ?? 4 / 3) }}
            loading="lazy"
          />
          <div className="space-y-3 text-sm">
            <MuscleChips title="Trabalha principalmente" ids={primary} strong />
            <MuscleChips title="Ajuda no movimento" ids={secondary} />
            {media.note && <p className="text-[13px] text-fg-2">{media.note}</p>}
            <p className="text-[13px] text-fg-muted">Copie a posição da foto e siga os passos em "Como fazer". Se doer, pare e use uma opção mais fácil.</p>
          </div>
        </div>
        <p className="text-[12px] text-fg-muted">
          Foto: {media.provider} · {media.license}
          {media.reviewStatus === 'draft' ? ' · posição ainda não revisada por profissional' : ''}
        </p>
      </section>
    )
  }

  const aspect = media.aspect ?? 0.5625
  const vertical = aspect < 1
  // vertical and square clips (our own animations are 1:1) keep the muscles beside them
  const side = aspect <= 1.2
  const ownAnimation = media.provider.startsWith('Meu Ritmo')
  // Safari only honours play() made inside the tap itself, so start the video here, not only in the effect
  const start = () => {
    const v = ref.current
    if (v) {
      primeInline(v)
      tryPlay(v, () => setPlaying(false))
    }
    setPlaying(true)
  }
  const restart = () => {
    const v = ref.current
    if (!v) return
    v.currentTime = 0
    setPlaying(true)
    tryPlay(v, () => setPlaying(false))
  }

  return (
    <section aria-label={`Vídeo de execução: ${exerciseName}`} className="space-y-3">
      <div className={vertical ? 'grid gap-4 sm:grid-cols-[minmax(0,260px)_1fr]' : side ? 'grid gap-4 sm:grid-cols-[minmax(0,380px)_1fr]' : 'space-y-3'}>
        <div
          className="relative mx-auto w-full overflow-hidden rounded-xl border border-line bg-bg-2 sm:mx-0"
          style={{
            aspectRatio: String(aspect),
            // at most ~half the screen tall, so controls and instructions stay in view
            width: `min(100%, calc(${vertical ? 52 : 56}vh * ${aspect}))`,
          }}
        >
          {status === 'loading' && playing && (
            <div className="absolute inset-0 grid place-items-center">
              <Spinner label="Carregando vídeo" />
            </div>
          )}
          {status === 'error' ? (
            <p role="alert" className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-fg-2">
              Não foi possível carregar o vídeo.
            </p>
          ) : media.kind === 'video' ? (
            <video
              ref={ref}
              src={mediaUrl(media.src)}
              poster={media.poster ? mediaUrl(media.poster) : undefined}
              muted
              loop
              playsInline
              preload="auto"
              autoPlay={!reducedMotion}
              aria-label={`Execução de ${exerciseName}`}
              className="size-full object-cover"
              onLoadedMetadata={() => setStatus('ready')}
              onLoadedData={() => setStatus('ready')}
              onPlaying={() => setStatus('ready')}
              onError={() => setStatus('error')}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />
          ) : playing ? (
            <img src={mediaUrl(media.src)} alt={`Execução de ${exerciseName}`} className="size-full object-cover" onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
          ) : (
            <button type="button" onClick={() => setPlaying(true)} className="absolute inset-0 grid place-items-center text-sm text-fg-2">
              {media.poster ? <img src={mediaUrl(media.poster)} alt="" className="absolute inset-0 size-full object-cover" /> : null}
              <span className="relative rounded-full bg-bg/80 px-3 py-1.5">Mostrar animação</span>
            </button>
          )}
          {media.kind === 'video' && !playing && status !== 'error' && (
            <button
              type="button"
              onClick={start}
              className="absolute inset-0 grid place-items-center"
              aria-label={`Ver o movimento de ${exerciseName}`}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-bg/85 px-4 py-2 text-sm font-medium text-fg">
                <Play className="size-4" aria-hidden="true" /> Toque para ver o movimento
              </span>
            </button>
          )}
        </div>

        {side && (
          <div className="space-y-3 text-sm">
            <MuscleChips title="Trabalha principalmente" ids={primary} strong />
            <MuscleChips title="Ajuda no movimento" ids={secondary} />
            {ownAnimation && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-fg-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-primary" aria-hidden="true" /> No boneco: principais
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#7E9A2A]" aria-hidden="true" /> auxiliares
                </span>
              </p>
            )}
            <p className="text-[13px] text-fg-muted">Imite o movimento no seu ritmo. Se doer, pare e use uma das opções “Para facilitar”.</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Controles do vídeo">
        <Button
          variant="secondary"
          size="sm"
          disabled={status === 'error'}
          leftIcon={playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          onClick={() => (playing ? setPlaying(false) : media.kind === 'video' ? start() : setPlaying(true))}
        >
          {playing ? 'Pausar' : 'Reproduzir'}
        </Button>
        {media.kind === 'video' && (
          <>
            <Button variant="secondary" size="sm" disabled={status !== 'ready'} leftIcon={<RotateCcw className="size-4" />} onClick={restart}>
              Reiniciar
            </Button>
            <div className="flex items-center gap-1" role="group" aria-label="Velocidade">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={speed === s}
                  onClick={() => setSpeed(s)}
                  className={
                    'h-9 rounded-full border px-3 text-[13px] transition-colors ' +
                    (speed === s ? 'border-primary bg-primary text-on-primary' : 'border-line-strong text-fg-2 hover:bg-card-hover hover:text-fg')
                  }
                >
                  {String(s).replace('.', ',')}×
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <p className="text-[12px] text-fg-muted">
        Vídeo: {media.provider} · {media.license}
        {media.reviewStatus === 'draft' ? ' · execução ainda não revisada por profissional' : ''}
      </p>
      {media.photo && (
        <figure className="flex items-start gap-3 rounded-xl border border-line bg-bg-2 p-3">
          <img
            src={mediaUrl(media.photo.src)}
            alt={`Foto real de ${exerciseName}`}
            className="h-24 w-32 shrink-0 rounded-lg border border-line object-cover sm:h-28 sm:w-40"
            loading="lazy"
          />
          <figcaption className="min-w-0 space-y-1 text-[13px]">
            <p className="font-medium text-fg">Foto real de referência</p>
            {media.photo.note && <p className="text-fg-2">{media.photo.note}</p>}
            <p className="text-[12px] text-fg-muted">
              Foto: {media.photo.provider} · {media.photo.license}
            </p>
          </figcaption>
        </figure>
      )}
    </section>
  )
}

function MuscleChips({ title, ids, strong }: { title: string; ids: MuscleId[]; strong?: boolean }) {
  if (!ids.length) return null
  return (
    <div>
      <p className="mb-1.5 text-[13px] text-fg-muted">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {ids.map((m) => (
          <li key={m} className={'rounded-full border px-2.5 py-1 text-[13px] ' + (strong ? 'border-primary/60 text-fg' : 'border-line-strong text-fg-2')}>
            {MUSCLE_LABEL[m]}
          </li>
        ))}
      </ul>
    </div>
  )
}
