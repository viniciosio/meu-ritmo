import { useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { CalendarClock, Dumbbell, Moon, Sparkles } from 'lucide-react'
import { Button, ButtonLink, Field, Input, Modal, Select, Switch, Textarea } from '@/components/ui'
import { cn } from '@/lib/cn'
import { validate, type FieldErrors } from '@/lib/validation'
import { toDateKey } from '@/lib/date'
import { toScheduleInput, type ScheduleInput } from '@/services/schedule'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { isNativeApp } from '@/lib/platform'
import { MUSCLE_GROUPS, type ScheduleItem, type ScheduleItemType } from '@/types'

const schema = z
  .object({
    type: z.enum(['workout', 'task', 'rest', 'other']),
    title: z.string().trim().max(80, 'Use no máximo 80 caracteres.'),
    workoutId: z.string().optional(),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Escolha uma data.'),
    startTime: z.string(),
    endTime: z.string().optional(),
  })
  .refine((v) => v.type !== 'workout' || !!v.workoutId, { path: ['workoutId'], message: 'Escolha uma ficha de treino.' })
  .refine((v) => v.type === 'workout' || v.type === 'rest' || v.title.length >= 2, { path: ['title'], message: 'Dê um nome à atividade.' })
  .refine((v) => v.type === 'rest' || /^\d{2}:\d{2}$/.test(v.startTime), { path: ['startTime'], message: 'Informe o horário de início.' })
  .refine((v) => !v.endTime || v.type === 'rest' || v.endTime > v.startTime, { path: ['endTime'], message: 'O término deve ser depois do início.' })

const TYPES: { value: ScheduleItemType; label: string; icon: typeof Dumbbell }[] = [
  { value: 'workout', label: 'Treino', icon: Dumbbell },
  { value: 'other', label: 'Atividade', icon: Sparkles },
  { value: 'rest', label: 'Descanso', icon: Moon },
]

const REMINDERS = [
  { value: '', label: 'Sem lembrete' },
  { value: '10', label: '10 min antes' },
  { value: '15', label: '15 min antes' },
  { value: '30', label: '30 min antes' },
  { value: '60', label: '1 hora antes' },
  { value: '120', label: '2 horas antes' },
]

interface Props {
  open: boolean
  onClose: () => void
  item?: ScheduleItem | null
  /** Occurrence date being edited, or default date for a new item. */
  dateKey?: string
}

export function ScheduleFormModal({ open, onClose, item, dateKey }: Props) {
  const { workouts, user } = useData()
  const actions = useActions()
  const { run, pending } = useAsyncAction()
  const active = useMemo(() => workouts.filter((w) => !w.archivedAt), [workouts])
  const blank = (): ScheduleInput => ({
    title: '',
    type: 'workout',
    dateKey: dateKey ?? toDateKey(new Date()),
    startTime: '18:00',
    endTime: '19:00',
    workoutId: active[0]?.id,
    muscleGroup: active[0]?.muscleGroup,
    notes: '',
    recurrence: 'weekly',
    reminderMinutes: user.preferences.notificationsEnabled ? user.preferences.defaultReminderMinutes : null,
  })
  const [v, setV] = useState<ScheduleInput>(blank)
  const [errors, setErrors] = useState<FieldErrors<ScheduleInput>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    setV(item ? toScheduleInput(item, dateKey ?? toDateKey(item.startsAt)) : blank())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, dateKey])

  const set = <K extends keyof ScheduleInput>(k: K, val: ScheduleInput[K]) => {
    setV((s) => ({ ...s, [k]: val }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = validate(schema, v)
    if (!res.ok) return setErrors(res.errors)
    const workout = active.find((w) => w.id === v.workoutId) ?? workouts.find((w) => w.id === v.workoutId)
    const input: ScheduleInput = {
      ...v,
      title: v.type === 'workout' ? workout?.name ?? v.title : v.type === 'rest' ? v.title.trim() || 'Descanso' : v.title,
      startTime: v.type === 'rest' ? '00:00' : v.startTime,
      endTime: v.type === 'rest' ? undefined : v.endTime || undefined,
      muscleGroup: v.type === 'rest' ? undefined : v.muscleGroup || (v.type === 'workout' ? workout?.muscleGroup : undefined),
    }
    const ok = await run(
      async () => {
        if (item) await actions.updateScheduleItem(item.id, input)
        else await actions.createScheduleItem(input)
        return true
      },
      { success: item ? 'Rotina atualizada' : 'Adicionado à rotina' },
    )
    if (ok) onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={item ? 'Editar item da rotina' : 'Adicionar à rotina'}
      description={item?.recurrence === 'weekly' ? 'Alterações valem para todas as semanas deste item.' : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" form="schedule-form" loading={pending}>
            {item ? 'Salvar' : 'Adicionar'}
          </Button>
        </>
      }
    >
      <form id="schedule-form" onSubmit={submit} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-fg-2">Tipo</legend>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map(({ value, label, icon: Icon }) => (
              <label
                key={value}
                className={cn(
                  'flex h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border text-[13px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                  v.type === value ? 'border-primary bg-primary/12 text-fg' : 'border-line-strong text-fg-2 hover:bg-card-hover',
                )}
              >
                <input type="radio" name="sched-type" className="sr-only" checked={v.type === value} onChange={() => set('type', value)} />
                <Icon className={cn('size-5', v.type === value ? 'text-primary' : 'text-fg-muted')} aria-hidden="true" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {v.type === 'workout' &&
          (active.length === 0 ? (
            <div className="rounded-lg border border-line bg-bg-2 p-4 text-sm text-fg-2">
              Você ainda não tem fichas de treino.{' '}
              <ButtonLink to="/treinos/novo" variant="ghost" size="sm" className="px-1 text-primary" onClick={onClose}>
                Criar treino
              </ButtonLink>
            </div>
          ) : (
            <Field label="Ficha de treino" required error={errors.workoutId}>
              {(p) => (
                <Select
                  {...p}
                  value={v.workoutId ?? ''}
                  placeholder="Selecione…"
                  onChange={(e) => {
                    const w = active.find((x) => x.id === e.target.value)
                    setV((s) => ({ ...s, workoutId: e.target.value || undefined, muscleGroup: w?.muscleGroup ?? s.muscleGroup }))
                    setErrors((er) => ({ ...er, workoutId: undefined }))
                  }}
                  options={active.map((w) => ({ value: w.id, label: w.name }))}
                />
              )}
            </Field>
          ))}

        {v.type !== 'workout' && (
          <Field label={v.type === 'rest' ? 'Descrição' : 'Atividade'} required={v.type === 'other'} optional={v.type === 'rest'} error={errors.title}>
            {(p) => <Input {...p} value={v.title} maxLength={80} placeholder={v.type === 'rest' ? 'Descanso' : 'Ex.: Cardio na esteira'} onChange={(e) => set('title', e.target.value)} />}
          </Field>
        )}

        <div className={cn('grid gap-3', v.type === 'rest' ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3')}>
          <Field label="Data" required error={errors.dateKey} className={v.type === 'rest' ? '' : 'col-span-2 sm:col-span-1'}>
            {(p) => <Input {...p} type="date" value={v.dateKey} onChange={(e) => set('dateKey', e.target.value)} />}
          </Field>
          {v.type !== 'rest' && (
            <>
              <Field label="Início" required error={errors.startTime}>
                {(p) => <Input {...p} type="time" value={v.startTime} onChange={(e) => set('startTime', e.target.value)} />}
              </Field>
              <Field label="Término" optional error={errors.endTime}>
                {(p) => <Input {...p} type="time" value={v.endTime ?? ''} onChange={(e) => set('endTime', e.target.value)} />}
              </Field>
            </>
          )}
        </div>

        {v.type !== 'rest' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Grupo muscular" optional>
              {(p) => (
                <Select {...p} value={v.muscleGroup ?? ''} placeholder="Nenhum" onChange={(e) => set('muscleGroup', e.target.value || undefined)} options={MUSCLE_GROUPS.map((g) => ({ value: g, label: g }))} />
              )}
            </Field>
            <Field label="Lembrete" hint={!user.preferences.notificationsEnabled && v.reminderMinutes !== null ? 'Ative os lembretes em Perfil para recebê-los.' : undefined}>
              {(p) => (
                <Select
                  {...p}
                  value={v.reminderMinutes === null || v.reminderMinutes === undefined ? '' : String(v.reminderMinutes)}
                  onChange={(e) => set('reminderMinutes', e.target.value ? Number(e.target.value) : null)}
                  options={REMINDERS}
                />
              )}
            </Field>
          </div>
        )}

        <Switch
          checked={v.recurrence === 'weekly'}
          onChange={(c) => set('recurrence', c ? 'weekly' : 'none')}
          label="Repetir toda semana"
          description="Aparece no mesmo dia da semana, sem precisar recriar."
        />

        <Field label="Observações" optional>
          {(p) => <Textarea {...p} rows={2} maxLength={240} value={v.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />}
        </Field>
        {v.type !== 'rest' && (
          <p className="flex items-center gap-2 text-xs text-fg-muted">
            <CalendarClock className="size-3.5" aria-hidden="true" /> {isNativeApp() ? 'O lembrete chega como notificação no celular.' : 'No navegador, o lembrete aparece com o Meu Ritmo aberto.'}
          </p>
        )}
      </form>
    </Modal>
  )
}
