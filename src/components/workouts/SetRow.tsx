import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { SetLog } from '@/types'

interface Props {
  set: SetLog
  unit: string
  displayWeight?: number
  onChange: (patch: { reps?: number | undefined; weight?: number | undefined }) => void
  onToggle: () => void
  onRemove?: () => void
  exerciseName: string
}

/** One set: weight + reps inputs (committed on blur/Enter) and a large completion toggle. */
export function SetRow({ set, unit, displayWeight, onChange, onToggle, onRemove, exerciseName }: Props) {
  const [w, setW] = useState(displayWeight !== undefined ? String(displayWeight) : '')
  const [r, setR] = useState(set.repsCompleted !== undefined ? String(set.repsCompleted) : '')
  useEffect(() => setW(displayWeight !== undefined ? String(displayWeight) : ''), [displayWeight])
  useEffect(() => setR(set.repsCompleted !== undefined ? String(set.repsCompleted) : ''), [set.repsCompleted])

  const commitW = () => {
    const n = Number(w.replace(',', '.'))
    if (w.trim() === '' ? displayWeight === undefined : n === displayWeight) return
    if (w.trim() === '') onChange({ weight: undefined })
    else if (Number.isFinite(n) && n >= 0) onChange({ weight: n })
    else setW(displayWeight !== undefined ? String(displayWeight) : '')
  }
  const commitR = () => {
    const n = Number(r)
    if (r.trim() === '' ? set.repsCompleted === undefined : n === set.repsCompleted) return
    if (r.trim() === '') onChange({ reps: undefined })
    else if (Number.isInteger(n) && n >= 0) onChange({ reps: n })
    else setR(set.repsCompleted !== undefined ? String(set.repsCompleted) : '')
  }
  const label = `${exerciseName}, série ${set.setNumber}`
  const inputCls =
    'tabular h-11 w-full min-w-0 rounded-lg border border-line-strong bg-bg-2 text-center text-[15px] font-medium text-fg focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/25 disabled:opacity-60'

  return (
    <div className={cn('grid grid-cols-[36px_1fr_1fr_48px] items-center gap-2 rounded-lg px-1 py-1.5 transition-colors sm:grid-cols-[44px_1fr_1fr_52px_36px]', set.completed && 'bg-success/[0.07]')}>
      <span className={cn('tabular grid size-8 place-items-center rounded-md text-sm font-semibold', set.completed ? 'bg-success/18 text-success' : 'bg-bg-2 text-fg-2')}>{set.setNumber}</span>
      <input
        aria-label={`${label}: carga em ${unit}`}
        inputMode="decimal"
        className={inputCls}
        value={w}
        placeholder="—"
        onChange={(e) => setW(e.target.value)}
        onBlur={commitW}
        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
      />
      <input
        aria-label={`${label}: repetições`}
        inputMode="numeric"
        className={inputCls}
        value={r}
        placeholder="—"
        onChange={(e) => setR(e.target.value.replace(/[^\d]/g, ''))}
        onBlur={commitR}
        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
      />
      <button
        type="button"
        aria-pressed={set.completed}
        aria-label={set.completed ? `Desmarcar ${label}` : `Concluir ${label}`}
        onClick={onToggle}
        className={cn(
          'grid h-11 w-full place-items-center rounded-lg border-2 transition-colors duration-[180ms]',
          set.completed ? 'border-success bg-success text-on-primary' : 'border-line-strong text-fg-muted hover:border-success hover:text-success',
        )}
      >
        <Check className="size-5" strokeWidth={3} aria-hidden="true" />
      </button>
      {onRemove ? (
        <button type="button" onClick={onRemove} aria-label={`Remover ${label}`} className="hidden size-9 place-items-center rounded-md text-fg-muted hover:bg-danger/10 hover:text-danger sm:grid">
          <X className="size-4" aria-hidden="true" />
        </button>
      ) : (
        <span className="hidden sm:block" />
      )}
    </div>
  )
}
