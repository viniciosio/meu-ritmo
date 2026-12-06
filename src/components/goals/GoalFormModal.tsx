import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { toDateKey } from '@/lib/date'
import { parseNumberInput, validate, type FieldErrors } from '@/lib/validation'
import { GOAL_METRIC_HELP, GOAL_METRIC_LABEL } from '@/services/goals'
import { useActions } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import type { Goal, GoalMetric } from '@/types'

interface FormValues {
  title: string
  description: string
  metric: GoalMetric
  target: string
  current: string
  unit: string
  deadlineKey: string
}

const schema = z
  .object({
    title: z.string().trim().min(3, 'Descreva a meta com pelo menos 3 caracteres.').max(80, 'Use no máximo 80 caracteres.'),
    description: z.string().max(240, 'Use no máximo 240 caracteres.'),
    metric: z.enum(['workouts_per_week', 'sessions_total', 'custom']),
    target: z.string().refine((v) => {
      const n = parseNumberInput(v)
      return n !== undefined && !Number.isNaN(n) && n > 0
    }, 'Informe um valor-alvo maior que zero.'),
    current: z.string().refine((v) => {
      const n = parseNumberInput(v)
      return n === undefined || (!Number.isNaN(n) && n >= 0)
    }, 'Informe um número válido.'),
    unit: z.string().max(12, 'Use no máximo 12 caracteres.'),
    deadlineKey: z.string(),
  })
  .refine((v) => v.metric !== 'workouts_per_week' || (parseNumberInput(v.target) ?? 0) <= 7, {
    path: ['target'],
    message: 'Uma semana tem no máximo 7 dias de treino.',
  })
  .refine((v) => !v.deadlineKey || v.deadlineKey >= toDateKey(new Date()), {
    path: ['deadlineKey'],
    message: 'O prazo não pode estar no passado.',
  })

export function GoalFormModal({ open, onClose, goal }: { open: boolean; onClose: () => void; goal?: Goal | null }) {
  const actions = useActions()
  const { run, pending } = useAsyncAction()
  const [v, setV] = useState<FormValues>(() => blank())
  const [errors, setErrors] = useState<FieldErrors<FormValues>>({})

  function blank(): FormValues {
    return { title: '', description: '', metric: 'workouts_per_week', target: '3', current: '0', unit: '', deadlineKey: '' }
  }

  useEffect(() => {
    if (!open) return
    setErrors({})
    setV(
      goal
        ? {
            title: goal.title,
            description: goal.description ?? '',
            metric: goal.metric,
            target: String(goal.target),
            current: String(goal.current),
            unit: goal.unit ?? '',
            deadlineKey: goal.deadline ? toDateKey(goal.deadline) : '',
          }
        : blank(),
    )
  }, [open, goal])

  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => {
    setV((s) => ({ ...s, [k]: val }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = validate(schema, v)
    if (!res.ok) return setErrors(res.errors)
    const input = {
      title: v.title,
      description: v.description,
      metric: v.metric,
      target: parseNumberInput(v.target)!,
      current: parseNumberInput(v.current) ?? 0,
      unit: v.unit,
      deadlineKey: v.deadlineKey || undefined,
    }
    const ok = await run(
      async () => {
        if (goal) await actions.updateGoal(goal.id, input)
        else await actions.createGoal(input)
        return true
      },
      { success: goal ? 'Meta atualizada' : 'Meta criada' },
    )
    if (ok) onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={goal ? 'Editar meta' : 'Nova meta'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" form="goal-form" loading={pending}>
            {goal ? 'Salvar alterações' : 'Criar meta'}
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Meta" required error={errors.title}>
          {(p) => <Input {...p} data-autofocus value={v.title} maxLength={80} placeholder="Ex.: Treinar 4x por semana" onChange={(e) => set('title', e.target.value)} />}
        </Field>
        <Field label="Como medir" hint={GOAL_METRIC_HELP[v.metric]}>
          {(p) => (
            <Select
              {...p}
              value={v.metric}
              onChange={(e) => set('metric', e.target.value as GoalMetric)}
              options={(Object.keys(GOAL_METRIC_LABEL) as GoalMetric[]).map((m) => ({ value: m, label: GOAL_METRIC_LABEL[m] }))}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={v.metric === 'workouts_per_week' ? 'Treinos por semana' : 'Valor-alvo'} required error={errors.target}>
            {(p) => <Input {...p} inputMode="decimal" value={v.target} onChange={(e) => set('target', e.target.value)} />}
          </Field>
          {v.metric === 'custom' ? (
            <Field label="Unidade" optional error={errors.unit}>
              {(p) => <Input {...p} value={v.unit} maxLength={12} placeholder="kg, km, min…" onChange={(e) => set('unit', e.target.value)} />}
            </Field>
          ) : (
            <Field label="Prazo" optional error={errors.deadlineKey}>
              {(p) => <Input {...p} type="date" value={v.deadlineKey} onChange={(e) => set('deadlineKey', e.target.value)} />}
            </Field>
          )}
        </div>
        {v.metric === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor atual" error={errors.current}>
              {(p) => <Input {...p} inputMode="decimal" value={v.current} onChange={(e) => set('current', e.target.value)} />}
            </Field>
            <Field label="Prazo" optional error={errors.deadlineKey}>
              {(p) => <Input {...p} type="date" value={v.deadlineKey} onChange={(e) => set('deadlineKey', e.target.value)} />}
            </Field>
          </div>
        )}
        <Field label="Observações" optional error={errors.description}>
          {(p) => <Textarea {...p} rows={2} maxLength={240} value={v.description} onChange={(e) => set('description', e.target.value)} />}
        </Field>
      </form>
    </Modal>
  )
}
