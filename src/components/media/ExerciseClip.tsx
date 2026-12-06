import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/cn'
import type { ExerciseMedia } from '@/catalog/exerciseMedia'
import { mediaUrl } from './ExerciseVideo'

interface Props {
  media: ExerciseMedia
  exerciseName: string
  className?: string
}

/**
 * Small looping execution clip for the guided session: plays silently next to the set controls so the
 * person can copy the movement. Tap to pause. Starts paused with "reduce motion". Speed and restart
 * live in the full player (exercise sheet).
 */
export function ExerciseClip({ media, exerciseName, className }: Props) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(!reducedMotion)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (playing) void v.play().catch(() => setPlaying(false))
    else v.pause()
  }, [playing, media.src])

  if (failed) {
    return (
      <div className={cn('grid place-items-center bg-bg-2 p-4 text-center text-[13px] text-fg-muted', className)} role="alert">
        Não foi possível carregar o vídeo.
      </div>
    )
  }

  if (media.kind === 'photo') {
    return (
      <div className={cn('relative overflow-hidden bg-bg-2', className)}>
        <img src={mediaUrl(media.src)} alt={`Execução de ${exerciseName}`} className="size-full object-cover" onError={() => setFailed(true)} />
      </div>
    )
  }

  const label = playing ? `Pausar vídeo de ${exerciseName}` : `Reproduzir vídeo de ${exerciseName}`
  return (
    <div className={cn('relative overflow-hidden bg-bg-2', className)}>
      {media.kind === 'video' ? (
        <video
          key={media.src}
          ref={ref}
          src={mediaUrl(media.src)}
          poster={media.poster ? mediaUrl(media.poster) : undefined}
          muted
          loop
          playsInline
          preload="metadata"
          autoPlay={!reducedMotion}
          aria-label={`Execução de ${exerciseName}`}
          className="size-full object-contain"
          onError={() => setFailed(true)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      ) : playing ? (
        <img src={mediaUrl(media.src)} alt={`Execução de ${exerciseName}`} className="size-full object-contain" onError={() => setFailed(true)} />
      ) : (
        media.poster && <img src={mediaUrl(media.poster)} alt={`Execução de ${exerciseName} (pausado)`} className="size-full object-contain" />
      )}
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={label}
        title={label}
        className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-full border border-line-strong bg-bg/80 text-fg backdrop-blur transition-colors hover:bg-card-hover"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </button>
    </div>
  )
}
