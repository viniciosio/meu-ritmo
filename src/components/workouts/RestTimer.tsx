import { useEffect, useRef, useState } from 'react'
import { Minus, Pause, Play, Plus, SkipForward, TimerReset } from 'lucide-react'
import { Button } from '@/components/ui'
import { formatClock } from '@/lib/date'
import { beep } from '@/hooks/useReminders'

export interface RestState {
  /** Epoch ms when the rest ends (running) */
  endsAt: number | null
  /** Remaining ms while paused */
  pausedRemaining: number | null
  total: number
  label: string
}

interface Props {
  state: RestState | null
  onChange: (s: RestState | null) => void
  sound: boolean
  onFinished?: () => void
  /** Hide the controls (e.g. while the whole workout is paused). */
  locked?: boolean
  /** Narrow layout without the progress ring (inside a card on phones). */
  compact?: boolean
}

/**
 * Rest countdown based on an absolute end timestamp (no drift, keeps correct time if the tab sleeps).
 * Ticks every 250ms via setInterval — never blocks the UI.
 */
export function RestTimer({ state, onChange, sound, onFinished, locked, compact }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const fired = useRef(false)
  const running = !!state?.endsAt

  useEffect(() => {
    if (!running) return
    fired.current = false
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [running, state?.endsAt])

  const remainingMs = state ? (state.endsAt ? Math.max(0, state.endsAt - now) : state.pausedRemaining ?? 0) : 0
  const remaining = Math.ceil(remainingMs / 1000)

  useEffect(() => {
    if (!state?.endsAt || remainingMs > 0 || fired.current) return
    fired.current = true
    if (sound) beep()
    if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200])
    onFinished?.()
    onChange(null)
  }, [remainingMs, state, sound, onChange, onFinished])

  if (!state) return null
  const pct = state.total ? Math.min(1, remainingMs / (state.total * 1000)) : 0
  const R = 26
  const C = 2 * Math.PI * R

  const adjust = (delta: number) => {
    if (state.endsAt) onChange({ ...state, endsAt: Math.max(Date.now() + 1000, state.endsAt + delta * 1000), total: Math.max(state.total + delta, 1) })
    else onChange({ ...state, pausedRemaining: Math.max(1000, (state.pausedRemaining ?? 0) + delta * 1000), total: Math.max(state.total + delta, 1) })
  }

  return (
    <div role="timer" aria-label="Cronômetro de descanso" className={compact ? 'flex animate-slide-up items-center gap-2 rounded-xl border border-line-strong bg-bg-2 p-3' : 'flex animate-slide-up items-center gap-4 rounded-card border border-line-strong bg-surface p-3 pr-4 shadow-pop sm:p-4'}>
      <div className={compact ? 'hidden' : 'relative grid size-16 shrink-0 place-items-center'}>
        <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="32" cy="32" r={R} fill="none" stroke="currentColor" strokeWidth="5" className="text-fg-muted/20" />
          <circle cx="32" cy="32" r={R} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-primary transition-[stroke-dashoffset] duration-200" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
        </svg>
        <TimerReset className="size-5 text-primary" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-fg-2">
          {locked ? 'Descanso pausado' : 'Descanso'} · {state.label}
        </p>
        <p className="timer-display mt-1 text-[28px] leading-tight" aria-live="off">
          {formatClock(remaining)}
        </p>
        <span className="sr-only" aria-live="polite">
          {remaining > 0 && remaining % 15 === 0 ? `${remaining} segundos restantes` : ''}
        </span>
      </div>
      <div className={locked ? 'hidden' : compact ? 'flex shrink-0 items-center gap-0.5' : 'flex items-center gap-1'}>
        <Button variant="ghost" size="sm" iconOnly aria-label="Menos 15 segundos" onClick={() => adjust(-15)}>
          <Minus className="size-4" />
        </Button>
        <Button variant="ghost" size="sm" iconOnly aria-label="Mais 15 segundos" onClick={() => adjust(15)}>
          <Plus className="size-4" />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          iconOnly
          aria-label={state.endsAt ? 'Pausar descanso' : 'Retomar descanso'}
          onClick={() =>
            state.endsAt
              ? onChange({ ...state, endsAt: null, pausedRemaining: remainingMs })
              : onChange({ ...state, endsAt: Date.now() + (state.pausedRemaining ?? 0), pausedRemaining: null })
          }
        >
          {state.endsAt ? <Pause className="size-4" /> : <Play className="size-4" />}
        </Button>
        <Button variant="primary" size="sm" iconOnly aria-label="Pular descanso" onClick={() => onChange(null)}>
          <SkipForward className="size-4" />
        </Button>
      </div>
    </div>
  )
}
