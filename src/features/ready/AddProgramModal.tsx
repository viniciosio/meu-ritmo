import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Play } from 'lucide-react'
import { Button, Field, Input, Modal, Select, Switch } from '@/components/ui'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { useWorkoutHandlers } from '@/components/workouts/useWorkoutHandlers'
import { formatDate } from '@/lib/date'
import { WEEKDAY_SHORT } from '@/catalog/labels'
import type { TrainingProgramTemplate } from '@/catalog/types'
import { findAddedProgram, frequenciesOf, weeklyPlan } from '@/services/readyPrograms'
import type { UserProgram } from '@/types'

/** "Adicionar aos meus treinos": choose frequency, optional weekly scheduling, confirm duplicates. */
export function AddProgramModal({ program, open, onClose }: { program: TrainingProgramTemplate; open: boolean; onClose: () => void }) {
  const data = useData()
  const actions = useActions()
  const navigate = useNavigate()
  const { run, pending } = useAsyncAction()
  const { start } = useWorkoutHandlers()
  const freqs = frequenciesOf(program)
  const [frequency, setFrequency] = useState(program.weeklyFrequency)
  const [schedule, setSchedule] = useState(true)
  const [time, setTime] = useState('18:00')
  const [error, setError] = useState<string>()
  const [added, setAdded] = useState<UserProgram | null>(null)
  const existing = findAddedProgram(data, program.id)

  useEffect(() => {
    if (!open) return
    setFrequency(program.weeklyFrequency)
    setAdded(null)
    setError(undefined)
  }, [open, program])

  const plan = weeklyPlan(program, frequency)
  const submit = async (allowDuplicate: boolean) => {
    if (schedule && !/^\d{2}:\d{2}$/.test(time)) return setError('Informe um horário válido.')
    const res = await run(
      () =>
        actions.addReadyProgram(program, {
          frequency,
          schedule: schedule ? { time, reminderMinutes: data.user.preferences.notificationsEnabled ? data.user.preferences.defaultReminderMinutes : null } : null,
          allowDuplicate,
        }),
      { success: 'Programa adicionado aos seus treinos' },
    )
    if (res) setAdded(res)
  }

  const firstWorkout = added ? data.workouts.find((w) => w.id === added.workoutIds[0]) : undefined

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={added ? 'Programa adicionado' : 'Adicionar aos meus treinos'}
      description={added ? undefined : program.name}
      footer={
        added ? (
          <>
            <Button variant="ghost" onClick={() => navigate('/treinos')}>
              Ver meus treinos
            </Button>
            {firstWorkout && (
              <Button leftIcon={<Play className="size-4" />} onClick={() => void start(firstWorkout)}>
                Iniciar {program.days[0].label}
              </Button>
            )}
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            {existing ? (
              <Button variant="secondary" loading={pending} onClick={() => void submit(true)}>
                Adicionar outra cópia
              </Button>
            ) : (
              <Button loading={pending} onClick={() => void submit(false)}>
                Adicionar {program.days.length} {program.days.length === 1 ? 'ficha' : 'fichas'}
              </Button>
            )}
          </>
        )
      }
    >
      {added ? (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm text-fg">
            <CheckCircle2 className="size-5 text-success" aria-hidden="true" /> {added.workoutIds.length} fichas criadas em Meus treinos
            {added.scheduleItemIds.length ? ` e ${added.scheduleItemIds.length} treinos agendados na rotina` : ''}.
          </p>
          <p className="text-[13px] text-fg-2">As fichas são suas: edite exercícios, cargas e descansos à vontade. O programa original do catálogo não muda.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {existing && (
            <p role="alert" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-fg">
              Você já adicionou este programa em {formatDate(existing.addedAt)}. Adicionar de novo cria uma segunda cópia das fichas.
            </p>
          )}
          {freqs.length > 1 && (
            <Field label="Treinos por semana" hint="As sessões seguem a ordem do programa e se repetem quando passam do número de dias">
              {(p) => (
                <Select {...p} value={String(frequency)} onChange={(e) => setFrequency(Number(e.target.value))} options={freqs.map((f) => ({ value: String(f), label: `${f} dias` }))} />
              )}
            </Field>
          )}
          <Switch checked={schedule} onChange={setSchedule} label="Agendar na minha rotina" description="Cria os treinos semanais a partir de hoje. Você pode mover ou remover depois." />
          {schedule && (
            <div className="space-y-3">
              <Field label="Horário" error={error}>
                {(p) => <Input {...p} type="time" value={time} onChange={(e) => (setTime(e.target.value), setError(undefined))} className="sm:max-w-[160px]" />}
              </Field>
              <ul className="flex flex-wrap gap-2" aria-label="Dias sugeridos">
                {plan.map(({ weekday, day }, i) => (
                  <li key={i} className="rounded-lg border border-line bg-bg-2 px-3 py-2 text-[13px]">
                    <span className="text-fg-muted">{WEEKDAY_SHORT[weekday]}</span> <span className="font-medium text-fg">{day.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[13px] text-fg-muted">Seus treinos atuais não serão alterados.</p>
        </div>
      )}
    </Modal>
  )
}
