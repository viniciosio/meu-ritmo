import { CalendarClock, MoreVertical, Pencil, Repeat, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, Dropdown } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatRelativeDay, formatTime } from '@/lib/date'
import { isOverdue } from '@/services/tasks'
import type { Task } from '@/types'
import { PRIORITY_LABEL } from './TaskFormModal'

interface TaskItemProps {
  task: Task
  onToggle: (task: Task) => void
  onEdit?: (task: Task) => void
  onDelete?: (task: Task) => void
  showDate?: boolean
  compact?: boolean
}

const priorityTone = { low: 'neutral', medium: 'warning', high: 'danger' } as const

export function TaskItem({ task, onToggle, onEdit, onDelete, showDate = true, compact }: TaskItemProps) {
  const done = task.status === 'completed'
  const overdue = isOverdue(task)
  const when = [showDate ? formatRelativeDay(task.scheduledAt) : null, task.hasTime ? formatTime(task.scheduledAt) : null]
    .filter(Boolean)
    .join(' · ')
  return (
    <div
      className={cn(
        'group flex items-start gap-3 rounded-lg border border-transparent transition-colors duration-[180ms]',
        compact ? 'px-2 py-2.5' : 'px-3 py-3 hover:border-line hover:bg-card-hover',
      )}
    >
      <Checkbox
        size="lg"
        tone="success"
        checked={done}
        onChange={() => onToggle(task)}
        aria-label={done ? `Marcar "${task.title}" como pendente` : `Concluir "${task.title}"`}
        className="pt-0.5"
      />
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-medium transition-colors', done ? 'text-fg-muted line-through' : 'text-fg')}>{task.title}</p>
        {!compact && task.description && <p className="mt-0.5 line-clamp-2 text-[13px] text-fg-2">{task.description}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-fg-muted">
          {when && (
            <span className={cn('inline-flex items-center gap-1', overdue && 'text-danger')}>
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {when}
            </span>
          )}
          {task.recurrence && task.recurrence !== 'none' && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3.5" aria-hidden="true" />
              {task.recurrence === 'daily' ? 'Diária' : 'Semanal'}
            </span>
          )}
          {!done && <Badge tone={priorityTone[task.priority]}>{PRIORITY_LABEL[task.priority]}</Badge>}
          {overdue && <Badge tone="danger">Atrasada</Badge>}
          {done && task.completedAt && <span className="text-success">Concluída às {formatTime(task.completedAt)}</span>}
        </div>
      </div>
      {(onEdit || onDelete) && (
        <Dropdown
          items={[
            ...(onEdit ? [{ label: 'Editar', icon: <Pencil />, onSelect: () => onEdit(task) }] : []),
            ...(onDelete ? [{ label: 'Excluir', icon: <Trash2 />, onSelect: () => onDelete(task), danger: true }] : []),
          ]}
          trigger={(p) => (
            <Button {...p} variant="ghost" size="sm" iconOnly aria-label={`Ações para "${task.title}"`} className="-mr-1 shrink-0">
              <MoreVertical className="size-4" />
            </Button>
          )}
        />
      )}
    </div>
  )
}
