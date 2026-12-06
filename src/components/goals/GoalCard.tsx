import { useState } from 'react'
import { CalendarClock, CheckCircle2, Minus, MoreVertical, Pause, Pencil, Play, Plus, RotateCcw, Target, Trash2, Trophy } from 'lucide-react'
import { Badge, Button, Card, Dropdown, ProgressBar } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/date'
import { formatNumber } from '@/lib/units'
import type { GoalProgress } from '@/services/metrics'
import { GOAL_METRIC_LABEL } from '@/services/goals'
import type { Goal } from '@/types'

interface GoalCardProps {
  goal: Goal
  progress: GoalProgress
  onEdit: (g: Goal) => void
  onDelete: (g: Goal) => void
  onStatus: (g: Goal, status: Goal['status']) => void
  onAdjust: (g: Goal, value: number) => void
  busy?: boolean
}

export function GoalCard({ goal, progress, onEdit, onDelete, onStatus, onAdjust, busy }: GoalCardProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const unit = goal.metric === 'workouts_per_week' || goal.metric === 'sessions_total' ? 'treinos' : goal.unit ?? ''
  const step = goal.metric === 'custom' ? (goal.target >= 50 ? 2.5 : 1) : 1
  const completed = goal.status === 'completed'
  const paused = goal.status === 'paused'
  return (
    <Card className={cn('flex flex-col', paused && 'opacity-80')}>
      <div className="flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <span
            className={cn(
              'grid size-11 shrink-0 place-items-center rounded-xl',
              completed ? 'bg-success/14 text-success' : 'bg-primary/14 text-primary',
            )}
          >
            {completed ? <Trophy className="size-5" aria-hidden="true" /> : <Target className="size-5" aria-hidden="true" />}
          </span>
          <Dropdown
            items={[
              ...(!completed ? [{ label: 'Editar', icon: <Pencil />, onSelect: () => onEdit(goal) }] : []),
              ...(goal.status === 'active' ? [{ label: 'Pausar', icon: <Pause />, onSelect: () => onStatus(goal, 'paused') }] : []),
              ...(paused ? [{ label: 'Retomar', icon: <Play />, onSelect: () => onStatus(goal, 'active') }] : []),
              ...(!completed ? [{ label: 'Marcar como concluída', icon: <CheckCircle2 />, onSelect: () => onStatus(goal, 'completed') }] : []),
              ...(completed ? [{ label: 'Reabrir meta', icon: <RotateCcw />, onSelect: () => onStatus(goal, 'active') }] : []),
              { label: 'Excluir', icon: <Trash2 />, danger: true, onSelect: () => onDelete(goal) },
            ]}
            trigger={(p) => (
              <Button {...p} variant="ghost" size="sm" iconOnly aria-label={`Ações para ${goal.title}`} className="-mr-2 -mt-1">
                <MoreVertical className="size-4" />
              </Button>
            )}
          />
        </div>
        <h3 className="mt-4 text-base font-semibold text-fg">{goal.title}</h3>
        {goal.description && <p className="mt-1 text-[13px] text-fg-2">{goal.description}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone="primary">{GOAL_METRIC_LABEL[goal.metric]}</Badge>
          {paused && <Badge>Pausada</Badge>}
          {completed && <Badge tone="success">Concluída</Badge>}
          {!completed && progress.reached && <Badge tone="success">Alvo atingido</Badge>}
          {progress.overdue && <Badge tone="danger">Prazo vencido</Badge>}
          {goal.demo && <Badge tone="accent">Exemplo</Badge>}
        </div>
        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <p className="tabular text-2xl font-semibold tracking-[-0.02em] text-fg">
              {formatNumber(progress.current)}
              <span className="ml-1 text-sm font-medium tracking-normal text-fg-muted">
                / {formatNumber(goal.target)} {unit}
              </span>
            </p>
            <span className="tabular text-sm font-semibold text-fg-2">{Math.round(progress.ratio * 100)}%</span>
          </div>
          <ProgressBar value={progress.current} max={goal.target} label={`Progresso de ${goal.title}`} tone={progress.reached || completed ? 'success' : 'primary'} />
          {goal.metric === 'workouts_per_week' && <p className="mt-2 text-xs text-fg-muted">Semana atual · atualiza ao finalizar treinos</p>}
          {goal.metric === 'sessions_total' && <p className="mt-2 text-xs text-fg-muted">Desde {formatDate(goal.createdAt)}</p>}
        </div>
        {goal.metric === 'custom' && goal.status === 'active' && (
          <div className="mt-4 flex items-center gap-2">
            <Button variant="secondary" size="sm" iconOnly aria-label="Diminuir progresso" disabled={busy || goal.current <= 0} onClick={() => onAdjust(goal, Math.max(0, goal.current - step))}>
              <Minus className="size-4" />
            </Button>
            <form
              className="flex-1"
              onSubmit={(e) => {
                e.preventDefault()
                const n = Number((draft ?? '').replace(',', '.'))
                if (draft !== null && Number.isFinite(n) && n >= 0) onAdjust(goal, n)
                setDraft(null)
              }}
            >
              <label className="sr-only" htmlFor={`goal-${goal.id}`}>
                Valor atual de {goal.title}
              </label>
              <input
                id={`goal-${goal.id}`}
                inputMode="decimal"
                value={draft ?? String(goal.current)}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={(e) => e.currentTarget.form?.requestSubmit()}
                className="tabular h-9 w-full rounded-md border border-line-strong bg-bg-2 text-center text-sm text-fg focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/25"
              />
            </form>
            <Button variant="secondary" size="sm" iconOnly aria-label="Aumentar progresso" disabled={busy} onClick={() => onAdjust(goal, goal.current + step)}>
              <Plus className="size-4" />
            </Button>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
        <span className={cn('inline-flex items-center gap-1.5 text-xs', progress.overdue ? 'text-danger' : 'text-fg-muted')}>
          <CalendarClock className="size-3.5" aria-hidden="true" />
          {completed && goal.completedAt
            ? `Concluída em ${formatDate(goal.completedAt)}`
            : goal.deadline
              ? progress.daysLeft! >= 0
                ? `${progress.daysLeft === 0 ? 'Vence hoje' : `${progress.daysLeft} dia(s) restantes`}`
                : `Venceu em ${formatDate(goal.deadline)}`
              : 'Sem prazo'}
        </span>
        {!completed && progress.reached && goal.metric !== 'workouts_per_week' && (
          <Button size="sm" variant="primary" leftIcon={<CheckCircle2 className="size-3.5" />} onClick={() => onStatus(goal, 'completed')}>
            Concluir
          </Button>
        )}
      </div>
    </Card>
  )
}
