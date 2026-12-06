import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ListChecks, Plus, Zap } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { useNow } from '@/hooks/useNow'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, Card, EmptyState, ProgressBar, Select, Tabs } from '@/components/ui'
import { TaskItem } from '@/components/tasks/TaskItem'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { useTaskHandlers } from '@/components/tasks/useTaskHandlers'
import { addDays, endOfWeek, formatLongDate, formatRelativeDay, fromDateKey, startOfWeek, toDateKey } from '@/lib/date'
import { isOverdue, QUICK_TASKS, sortTasks, taskDateKey, visibleTasks } from '@/services/tasks'
import type { Task } from '@/types'

type StatusFilter = 'todas' | 'pendentes' | 'concluidas'
type PeriodFilter = 'hoje' | 'semana' | 'proximos' | 'tudo'

const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: 'hoje', label: 'Hoje' },
  { value: 'semana', label: 'Esta semana' },
  { value: 'proximos', label: 'Próximos 14 dias' },
  { value: 'tudo', label: 'Todo o período' },
]

export default function TasksPage() {
  const data = useData()
  const actions = useActions()
  const now = useNow()
  const { run } = useAsyncAction()
  const { toggle, remove } = useTaskHandlers()
  const [params, setParams] = useSearchParams()
  const status = (params.get('filtro') as StatusFilter) || 'todas'
  const period = (params.get('periodo') as PeriodFilter) || 'semana'
  const [modal, setModal] = useState<{ open: boolean; task?: Task | null }>({ open: false })
  const weekStartsOn = data.user.preferences.weekStartsOn
  const today = toDateKey(now)

  // Deep link from search: /tarefas?tarefa=<id> opens the editor.
  useEffect(() => {
    const id = params.get('tarefa')
    if (!id) return
    const t = data.tasks.find((x) => x.id === id && !x.deletedAt)
    if (t) setModal({ open: true, task: t })
    const next = new URLSearchParams(params)
    next.delete('tarefa')
    setParams(next, { replace: true })
  }, [params, data.tasks, setParams])

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    next.set(key, value)
    setParams(next, { replace: true })
  }

  const { inPeriod, groups, counts, overdue } = useMemo(() => {
    const all = visibleTasks(data.tasks)
    let from = '0000-00-00'
    let to = '9999-12-31'
    if (period === 'hoje') from = to = today
    else if (period === 'semana') {
      from = toDateKey(startOfWeek(now, weekStartsOn))
      to = toDateKey(endOfWeek(now, weekStartsOn))
    } else if (period === 'proximos') {
      from = today
      to = toDateKey(addDays(now, 14))
    }
    const inPeriod = all.filter((t) => {
      const k = taskDateKey(t)
      return k >= from && k <= to
    })
    // Overdue pending tasks always surface (outside the period too) so nothing gets lost.
    const overdue = sortTasks(all.filter((t) => isOverdue(t, now) && taskDateKey(t) < today && !inPeriod.includes(t)))
    const counts = {
      todas: inPeriod.length,
      pendentes: inPeriod.filter((t) => t.status === 'pending').length,
      concluidas: inPeriod.filter((t) => t.status === 'completed').length,
    }
    const filtered = inPeriod.filter((t) => (status === 'pendentes' ? t.status === 'pending' : status === 'concluidas' ? t.status === 'completed' : true))
    const map = new Map<string, Task[]>()
    for (const t of sortTasks(filtered)) {
      const k = taskDateKey(t)
      map.set(k, [...(map.get(k) ?? []), t])
    }
    const groups = [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1))
    return { inPeriod, groups, counts, overdue: status === 'concluidas' ? [] : overdue }
  }, [data.tasks, period, status, today, now, weekStartsOn])

  const done = inPeriod.filter((t) => t.status === 'completed').length
  const quickAdd = (q: (typeof QUICK_TASKS)[number]) =>
    run(() => actions.createTask({ title: q.title, description: q.description, priority: q.priority, dateKey: today, recurrence: 'none' }), {
      success: `"${q.title}" adicionada para hoje`,
    })

  const renderList = (list: Task[]) => (
    <ul className="space-y-0.5">
      {list.map((t) => (
        <li key={t.id}>
          <TaskItem task={t} showDate={false} onToggle={toggle} onEdit={(task) => setModal({ open: true, task })} onDelete={remove} />
        </li>
      ))}
    </ul>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tarefas diárias"
        description="Checklist da sua rotina fitness: aquecimento, cardio, registros e o que mais você precisar."
        actions={
          <Button leftIcon={<Plus className="size-4" />} onClick={() => setModal({ open: true, task: null })}>
            Nova tarefa
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <p className="mb-3 flex items-center gap-1.5 text-[13px] font-medium text-fg-2">
          <Zap className="size-4 text-accent" aria-hidden="true" /> Adicionar rapidamente para hoje
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_TASKS.map((q) => (
            <Button key={q.title} variant="secondary" size="sm" leftIcon={<Plus className="size-3.5" />} onClick={() => void quickAdd(q)}>
              {q.title}
            </Button>
          ))}
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          label="Filtrar por status"
          idPrefix="tasks"
          value={status}
          onChange={(v) => setParam('filtro', v)}
          items={[
            { value: 'todas', label: 'Todas', count: counts.todas },
            { value: 'pendentes', label: 'Pendentes', count: counts.pendentes },
            { value: 'concluidas', label: 'Concluídas', count: counts.concluidas },
          ]}
        />
        <div className="flex items-center gap-3 sm:w-56">
          <label htmlFor="task-period" className="sr-only">
            Período
          </label>
          <Select id="task-period" value={period} onChange={(e) => setParam('periodo', e.target.value)} options={PERIOD_OPTIONS} className="h-10" />
        </div>
      </div>

      {inPeriod.length > 0 && (
        <div className="flex items-center gap-4">
          <ProgressBar value={done} max={inPeriod.length} label="Tarefas concluídas no período" tone="success" className="flex-1" />
          <span className="tabular shrink-0 text-[13px] text-fg-2">
            {done} de {inPeriod.length} concluídas
          </span>
        </div>
      )}

      <div id="tasks-panel" role="tabpanel" aria-labelledby={`tasks-tab-${status}`} className="space-y-4">
        {overdue.length > 0 && (
          <Card className="border-danger/25">
            <div className="px-5 pt-4">
              <h2 className="text-sm font-semibold text-danger">Atrasadas ({overdue.length})</h2>
            </div>
            <div className="p-2">{renderList(overdue)}</div>
          </Card>
        )}
        {groups.length === 0 ? (
          <Card>
            <EmptyState
              icon={<ListChecks />}
              title={status === 'concluidas' ? 'Nenhuma tarefa concluída neste período' : 'Nenhuma tarefa por aqui'}
              description={status === 'concluidas' ? 'Conclua tarefas para vê-las aqui.' : 'Crie uma tarefa ou use as sugestões rápidas acima.'}
              action={
                status !== 'concluidas' && (
                  <Button onClick={() => setModal({ open: true, task: null })} leftIcon={<Plus className="size-4" />}>
                    Adicionar primeira tarefa
                  </Button>
                )
              }
            />
          </Card>
        ) : (
          groups.map(([key, list]) => (
            <Card key={key}>
              <div className="flex items-baseline justify-between gap-3 px-5 pt-4">
                <h2 className="text-sm font-semibold text-fg">
                  {formatRelativeDay(fromDateKey(key), now)}
                </h2>
                <span className="text-xs text-fg-muted">{formatLongDate(fromDateKey(key))}</span>
              </div>
              <div className="p-2">{renderList(list)}</div>
            </Card>
          ))
        )}
      </div>

      <TaskFormModal open={modal.open} task={modal.task} onClose={() => setModal({ open: false })} defaultDateKey={today} />
    </div>
  )
}
