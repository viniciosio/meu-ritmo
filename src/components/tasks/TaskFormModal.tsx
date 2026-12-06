import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Repeat, Zap } from 'lucide-react'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { cn } from '@/lib/cn'
import { toDateKey, toTimeValue } from '@/lib/date'
import { validate, type FieldErrors } from '@/lib/validation'
import { QUICK_TASKS, type TaskInput } from '@/services/tasks'
import { useActions } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import type { Task, TaskPriority } from '@/types'

const schema = z.object({
  title: z.string().trim().min(2, 'Dê um título com pelo menos 2 caracteres.').max(80, 'Use no máximo 80 caracteres.'),
  description: z.string().max(300, 'Use no máximo 300 caracteres.').optional(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Escolha uma data.'),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Horário inválido.')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  priority: z.enum(['low', 'medium', 'high']),
  recurrence: z.enum(['none', 'daily', 'weekly']),
})

export const PRIORITY_LABEL: Record<TaskPriority, string> = { low: 'Baixa', medium: 'Média', high: 'Alta' }
const PRIORITY_DOT: Record<TaskPriority, string> = { low: 'bg-fg-muted', medium: 'bg-warning', high: 'bg-danger' }

interface Props {
  open: boolean
  onClose: () => void
  task?: Task | null
  defaultDateKey?: string
}

export function TaskFormModal({ open, onClose, task, defaultDateKey }: Props) {
  const actions = useActions()
  const { run, pending } = useAsyncAction()
  const empty = (): TaskInput => ({
    title: '',
    description: '',
    dateKey: defaultDateKey ?? toDateKey(new Date()),
    time: '',
    priority: 'medium',
    recurrence: 'none',
  })
  const [values, setValues] = useState<TaskInput>(empty)
  const [errors, setErrors] = useState<FieldErrors<TaskInput>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    setValues(
      task
        ? {
            title: task.title,
            description: task.description ?? '',
            dateKey: toDateKey(task.scheduledAt),
            time: task.hasTime ? toTimeValue(task.scheduledAt) : '',
            priority: task.priority,
            recurrence: task.recurrence ?? 'none',
          }
        : empty(),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task])

  const set = <K extends keyof TaskInput>(k: K, v: TaskInput[K]) => {
    setValues((s) => ({ ...s, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = validate(schema, values)
    if (!res.ok) {
      setErrors(res.errors)
      return
    }
    const ok = await run(
      async () => {
        if (task) await actions.updateTask(task.id, res.data)
        else await actions.createTask(res.data)
        return true
      },
      { success: task ? 'Tarefa atualizada' : 'Tarefa criada' },
    )
    if (ok) onClose()
  }

  const formId = 'task-form'
  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={task ? 'Editar tarefa' : 'Nova tarefa'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            {task ? 'Salvar alterações' : 'Criar tarefa'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-5">
        {!task && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-fg-2">
              <Zap className="size-3.5 text-accent" aria-hidden="true" /> Sugestões rápidas
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_TASKS.map((q) => (
                <button
                  key={q.title}
                  type="button"
                  onClick={() => setValues((s) => ({ ...s, title: q.title, description: q.description, priority: q.priority }))}
                  className={cn(
                    'h-8 rounded-full border px-3 text-[13px] transition-colors duration-[180ms]',
                    values.title === q.title ? 'border-primary bg-primary/14 text-fg' : 'border-line-strong text-fg-2 hover:bg-card-hover hover:text-fg',
                  )}
                >
                  {q.title}
                </button>
              ))}
            </div>
          </div>
        )}
        <Field label="Título" required error={errors.title}>
          {(p) => <Input {...p} value={values.title} maxLength={80} placeholder="Ex.: Alongamento pós-treino" onChange={(e) => set('title', e.target.value)} data-autofocus />}
        </Field>
        <Field label="Descrição" optional error={errors.description}>
          {(p) => <Textarea {...p} rows={2} maxLength={300} value={values.description} onChange={(e) => set('description', e.target.value)} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data" required error={errors.dateKey}>
            {(p) => <Input {...p} type="date" value={values.dateKey} onChange={(e) => set('dateKey', e.target.value)} />}
          </Field>
          <Field label="Horário" optional error={errors.time}>
            {(p) => <Input {...p} type="time" value={values.time} onChange={(e) => set('time', e.target.value)} />}
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-fg-2">Prioridade</legend>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
              <label
                key={p}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                  values.priority === p ? 'border-primary bg-primary/12 text-fg' : 'border-line-strong text-fg-2 hover:bg-card-hover',
                )}
              >
                <input type="radio" name="priority" className="sr-only" checked={values.priority === p} onChange={() => set('priority', p)} />
                <span className={cn('size-2 rounded-full', PRIORITY_DOT[p])} aria-hidden="true" />
                {PRIORITY_LABEL[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field
          label="Repetir"
          hint={
            task?.seriesId
              ? 'Alterações de título, horário e prioridade valem para esta e as próximas ocorrências pendentes.'
              : 'Tarefas recorrentes geram as próximas ocorrências automaticamente.'
          }
        >
          {(p) => (
            <Select
              {...p}
              value={values.recurrence}
              onChange={(e) => set('recurrence', e.target.value as TaskInput['recurrence'])}
              options={[
                { value: 'none', label: 'Não repetir' },
                { value: 'daily', label: 'Todos os dias' },
                { value: 'weekly', label: 'Toda semana' },
              ]}
            />
          )}
        </Field>
        {values.recurrence !== 'none' && (
          <p className="flex items-center gap-2 rounded-lg bg-primary/8 px-3 py-2 text-xs text-fg-2">
            <Repeat className="size-3.5 text-primary" aria-hidden="true" />
            As próximas ocorrências aparecem na lista e no calendário das próximas duas semanas.
          </p>
        )}
      </form>
    </Modal>
  )
}

export { PRIORITY_DOT }
