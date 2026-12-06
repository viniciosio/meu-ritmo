import { useEffect, useState } from 'react'
import { Button, Field, Input, Modal } from '@/components/ui'
import { cn } from '@/lib/cn'
import { toTimeValue } from '@/lib/date'
import { useActions } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import type { ScheduleOccurrence } from '@/types'

export function RescheduleModal({ occurrence, onClose }: { occurrence: ScheduleOccurrence | null; onClose: () => void }) {
  const actions = useActions()
  const { run, pending } = useAsyncAction()
  const [dateKey, setDateKey] = useState('')
  const [time, setTime] = useState('')
  const [scope, setScope] = useState<'single' | 'all'>('single')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!occurrence) return
    setDateKey(occurrence.dateKey)
    setTime(toTimeValue(occurrence.start.toISOString()))
    setScope('single')
    setError(undefined)
  }, [occurrence])

  const weekly = occurrence?.item.recurrence === 'weekly'
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!occurrence) return
    if (!dateKey || !/^\d{2}:\d{2}$/.test(time)) return setError('Informe a nova data e o horário.')
    if (dateKey === occurrence.dateKey && time === toTimeValue(occurrence.start.toISOString())) return setError('Escolha uma data ou horário diferente.')
    const ok = await run(
      async () => {
        await actions.rescheduleOccurrence(occurrence.item.id, occurrence.dateKey, dateKey, time, weekly ? scope : 'all')
        return true
      },
      { success: 'Reagendado' },
    )
    if (ok) onClose()
  }

  return (
    <Modal
      open={!!occurrence}
      onClose={onClose}
      title="Reagendar"
      description={occurrence?.item.title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="reschedule-form" loading={pending}>
            Reagendar
          </Button>
        </>
      }
    >
      <form id="reschedule-form" onSubmit={submit} noValidate className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nova data" required error={error}>
            {(p) => <Input {...p} type="date" value={dateKey} onChange={(e) => (setDateKey(e.target.value), setError(undefined))} data-autofocus />}
          </Field>
          <Field label="Horário" required>
            {(p) => <Input {...p} type="time" value={time} onChange={(e) => (setTime(e.target.value), setError(undefined))} />}
          </Field>
        </div>
        {weekly && (
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-fg-2">Aplicar a</legend>
            <div className="grid gap-2">
              {[
                { v: 'single' as const, l: 'Somente esta ocorrência', d: 'As outras semanas continuam iguais.' },
                { v: 'all' as const, l: 'Todas as semanas', d: 'Muda o dia/horário fixo deste item.' },
              ].map((o) => (
                <label
                  key={o.v}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                    scope === o.v ? 'border-primary bg-primary/10' : 'border-line-strong hover:bg-card-hover',
                  )}
                >
                  <input type="radio" name="scope" className="mt-1 accent-[var(--fytro-primary)]" checked={scope === o.v} onChange={() => setScope(o.v)} />
                  <span>
                    <span className="block text-sm font-medium text-fg">{o.l}</span>
                    <span className="block text-xs text-fg-muted">{o.d}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </form>
    </Modal>
  )
}
