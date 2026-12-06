import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, Dumbbell, Flag, History, Layers, Plus, Timer, Trash2, Weight, X } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useNow } from '@/hooks/useNow'
import { useWeightUnit } from '@/hooks/usePreferences'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { Badge, Button, ButtonLink, Card, EmptyState, Field, Modal, ProgressBar, Textarea, useConfirm, useToast } from '@/components/ui'
import { RestTimer, type RestState } from '@/components/workouts/RestTimer'
import { SetRow } from '@/components/workouts/SetRow'
import { cn } from '@/lib/cn'
import { GuidedSession } from './GuidedSession'
import { formatClock, formatDate, formatDuration, formatTime } from '@/lib/date'
import { addSet, lastPerformance, removeSet, sessionProgress, updateSet } from '@/services/sessions'
import { completedSetCount, sessionVolume } from '@/services/metrics'
import type { ExerciseLog, WorkoutSession } from '@/types'

export default function SessionPage() {
  const { sessionId } = useParams()
  const { sessions } = useData()
  const session = sessions.find((s) => s.id === sessionId)
  if (!session) {
    return (
      <EmptyState
        icon={<Dumbbell />}
        title="Sessão não encontrada"
        description="Ela pode ter sido descartada ou excluída do histórico."
        action={<ButtonLink to="/treinos">Ir para treinos</ButtonLink>}
      />
    )
  }
  if (session.status !== 'in_progress') return <SessionSummary session={session} />
  return session.guided ? <GuidedSession session={session} /> : <ActiveSession session={session} />
}

function ActiveSession({ session }: { session: WorkoutSession }) {
  const { sessions, user } = useData()
  const actions = useActions()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const { run, pending } = useAsyncAction()
  const { unit, display, parse, format } = useWeightUnit()
  const now = useNow(1000)
  const [rest, setRest] = useState<RestState | null>(null)
  const [finishOpen, setFinishOpen] = useState(false)
  const [notes, setNotes] = useState('')
  const progress = sessionProgress(session)
  const elapsed = (now.getTime() - new Date(session.startedAt).getTime()) / 1000
  const history = useMemo(() => sessions.filter((s) => s.id !== session.id), [sessions, session.id])

  const patch = useCallback(
    (fn: (s: WorkoutSession) => WorkoutSession) =>
      actions.patchSession(session.id, fn).catch((err: Error) => toast.error('Não foi possível salvar a série', err.message)),
    [actions, session.id, toast],
  )

  const toggleSet = (log: ExerciseLog, setId: string) => {
    const set = log.sets.find((s) => s.id === setId)!
    const completing = !set.completed
    void patch((s) => updateSet(s, log.id, setId, { completed: completing }))
    if (completing && log.restSeconds > 0) {
      const isLastOverall = progress.done + 1 >= progress.total
      if (!isLastOverall) setRest({ endsAt: Date.now() + log.restSeconds * 1000, pausedRemaining: null, total: log.restSeconds, label: log.exerciseName })
    }
  }

  const finish = async () => {
    const done = await run(() => actions.finishSession(session.id, notes), { success: 'Treino finalizado', successDescription: 'Sessão salva no histórico.' })
    if (done) {
      setFinishOpen(false)
      setRest(null)
    }
  }

  const discard = async () => {
    const ok = await confirm({
      title: 'Descartar esta sessão?',
      description: 'Nada desta sessão será salvo no histórico. Essa ação não pode ser desfeita.',
      confirmLabel: 'Descartar sessão',
      tone: 'danger',
    })
    if (!ok) return
    const res = await run(async () => {
      await actions.abandonSession(session.id)
      return true
    }, { success: 'Sessão descartada' })
    if (res) navigate('/treinos')
  }

  const remaining = progress.total - progress.done
  const volume = sessionVolume(session)

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-32">
      <div className="flex items-center justify-between gap-2">
        <ButtonLink to={session.workoutId ? `/treinos/${session.workoutId}` : '/treinos'} variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="-ml-2">
          Ficha
        </ButtonLink>
        <Button variant="ghost" size="sm" leftIcon={<X className="size-4" />} onClick={() => void discard()} className="text-fg-muted hover:text-danger">
          Descartar
        </Button>
      </div>

      <div className="sticky top-[68px] z-10 -mx-4 bg-bg/95 px-4 pb-2 pt-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-[72px]">
      <Card className="overflow-hidden p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Badge tone="success" icon={<span className="size-1.5 rounded-full bg-success" />}>
              Em andamento
            </Badge>
            <h1 className="mt-2 truncate text-xl font-semibold text-fg sm:text-2xl">{session.workoutName}</h1>
            <p className="mt-0.5 text-xs text-fg-muted">Iniciado às {formatTime(session.startedAt)}</p>
          </div>
          <div className="text-right">
            <p className="mb-1 text-xs text-fg-muted">Tempo</p>
            <p className="timer-display text-2xl" role="timer" aria-label="Tempo de treino">
              {formatClock(elapsed)}
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <ProgressBar value={progress.done} max={progress.total} label="Séries concluídas" className="flex-1" tone={progress.done === progress.total ? 'success' : 'primary'} />
          <span className="tabular shrink-0 text-sm font-semibold text-fg">
            {progress.done}/{progress.total}
          </span>
        </div>
      </Card>
      </div>

      <ol className="space-y-4">
        {session.exerciseLogs.map((log, idx) => {
          const prev = lastPerformance(history, log.exerciseId, log.exerciseName)
          const doneSets = log.sets.filter((s) => s.completed).length
          const allDone = doneSets === log.sets.length && log.sets.length > 0
          return (
            <li key={log.id}>
              <Card className={cn('p-4 sm:p-5', allDone && 'border-success/30')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-fg-muted">Exercício {idx + 1} de {session.exerciseLogs.length}</p>
                    <h2 className="mt-0.5 flex items-center gap-2 text-base font-semibold text-fg">
                      {log.exerciseName}
                      {allDone && <CheckCircle2 className="size-4 text-success" aria-label="Exercício concluído" />}
                    </h2>
                    <p className="mt-1 text-xs text-fg-2">
                      Plano: {log.sets.length > 0 ? `${log.plannedReps ?? '—'} reps` : '—'}
                      {log.plannedWeightKg !== undefined ? ` · ${format(log.plannedWeightKg)}` : ''} · descanso {formatClock(log.restSeconds)}
                      {prev && prev.weightKg !== undefined && <span className="text-fg-muted"> · Última vez: {format(prev.weightKg)} × {prev.reps ?? '—'}</span>}
                    </p>
                    {log.notes && <p className="mt-1 text-xs text-fg-muted">{log.notes}</p>}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Timer className="size-4" />}
                    onClick={() => setRest({ endsAt: Date.now() + log.restSeconds * 1000, pausedRemaining: null, total: log.restSeconds, label: log.exerciseName })}
                    disabled={log.restSeconds <= 0}
                    className="shrink-0"
                  >
                    <span className="hidden sm:inline">Descanso</span>
                    <span className="sr-only sm:hidden">Iniciar descanso</span>
                  </Button>
                </div>
                <div className="mt-4 grid grid-cols-[36px_1fr_1fr_48px] gap-2 px-1 text-[11px] font-medium text-fg-muted sm:grid-cols-[44px_1fr_1fr_52px_36px]" aria-hidden="true">
                  <span className="text-center">Série</span>
                  <span className="text-center">{unit}</span>
                  <span className="text-center">Reps</span>
                  <span className="text-center">Ok</span>
                </div>
                <div className="mt-1 space-y-1">
                  {log.sets.map((set) => (
                    <SetRow
                      key={set.id}
                      set={set}
                      unit={unit}
                      exerciseName={log.exerciseName}
                      displayWeight={display(set.weightKg)}
                      onChange={(change) =>
                        void patch((s) =>
                          updateSet(s, log.id, set.id, {
                            ...('reps' in change ? { repsCompleted: change.reps } : {}),
                            ...('weight' in change ? { weightKg: parse(change.weight) } : {}),
                          }),
                        )
                      }
                      onToggle={() => toggleSet(log, set.id)}
                      onRemove={log.sets.length > 1 ? () => void patch((s) => removeSet(s, log.id, set.id)) : undefined}
                    />
                  ))}
                </div>
                <Button variant="ghost" size="sm" leftIcon={<Plus className="size-4" />} className="mt-2" onClick={() => void patch((s) => addSet(s, log.id))}>
                  Adicionar série
                </Button>
              </Card>
            </li>
          )
        })}
      </ol>

      {/* Bottom action area: rest timer + finish */}
      <div className="fixed inset-x-0 bottom-[64px] z-20 px-4 pb-3 md:bottom-0 md:left-[76px] md:pb-6 lg:left-[248px]">
        <div className="safe-bottom mx-auto max-w-3xl space-y-2">
          <RestTimer state={rest} onChange={setRest} sound={user.preferences.reminderSound} onFinished={() => toast.info('Descanso finalizado', 'Hora da próxima série.')} />
          <Button size="lg" fullWidth leftIcon={<Flag className="size-4" />} onClick={() => setFinishOpen(true)} className="shadow-pop">
            Finalizar treino
          </Button>
        </div>
      </div>

      <Modal
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        dismissible={!pending}
        title="Finalizar treino?"
        description="A sessão será salva no histórico e as métricas serão atualizadas."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFinishOpen(false)}>
              Continuar treinando
            </Button>
            <Button onClick={() => void finish()} loading={pending} disabled={progress.done === 0}>
              Finalizar e salvar
            </Button>
          </>
        }
      >
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            { l: 'Duração', v: formatDuration(elapsed) },
            { l: 'Séries', v: `${progress.done}/${progress.total}` },
            { l: 'Volume', v: format(volume) },
          ].map((x) => (
            <div key={x.l} className="rounded-lg bg-bg-2 px-2 py-3">
              <dd className="tabular text-base font-semibold text-fg">{x.v}</dd>
              <dt className="text-[11px] text-fg-muted">{x.l}</dt>
            </div>
          ))}
        </dl>
        {progress.done === 0 ? (
          <p role="alert" className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">
            Conclua pelo menos uma série para finalizar. Se não treinou, descarte a sessão.
          </p>
        ) : (
          remaining > 0 && (
            <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-sm text-fg-2">
              {remaining} série(s) não marcada(s) serão registradas como não realizadas.
            </p>
          )
        )}
        <Field label="Como foi o treino?" optional className="mt-4">
          {(p) => <Textarea {...p} rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Energia, dores, ajustes para a próxima…" />}
        </Field>
      </Modal>
    </div>
  )
}

function SessionSummary({ session }: { session: WorkoutSession }) {
  const actions = useActions()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { run } = useAsyncAction()
  const { format } = useWeightUnit()
  const plannedSets = session.exerciseLogs.reduce((n, l) => n + l.sets.length, 0)

  const remove = async () => {
    const ok = await confirm({
      title: 'Excluir sessão do histórico?',
      description: 'As métricas de progresso serão recalculadas sem esta sessão.',
      confirmLabel: 'Excluir sessão',
      tone: 'danger',
    })
    if (!ok) return
    const res = await run(async () => {
      await actions.deleteSession(session.id)
      return true
    }, { success: 'Sessão excluída' })
    if (res) navigate('/progresso')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <ButtonLink to="/progresso#historico" variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="-ml-2">
          Histórico
        </ButtonLink>
        <Button variant="ghost" size="sm" leftIcon={<Trash2 className="size-4" />} onClick={() => void remove()} className="text-fg-muted hover:text-danger">
          Excluir
        </Button>
      </div>
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-success/10 blur-2xl" aria-hidden="true" />
        <Badge tone="success" icon={<CheckCircle2 />}>
          Treino finalizado
        </Badge>
        <h1 className="mt-3 text-2xl font-semibold text-fg sm:text-[28px]">{session.workoutName}</h1>
        <p className="mt-1 text-sm text-fg-2">
          {formatDate(session.finishedAt!)} · {formatTime(session.startedAt)}–{formatTime(session.finishedAt!)}
          {session.demo && <Badge tone="accent" className="ml-2">Exemplo</Badge>}
        </p>
        <dl className={cn('mt-6 grid grid-cols-2 gap-3', session.guided ? 'sm:grid-cols-3' : 'sm:grid-cols-4')}>
          {[
            { icon: Clock, l: 'Duração', v: formatDuration(session.durationSeconds ?? 0) },
            { icon: Layers, l: 'Séries feitas', v: `${completedSetCount(session)}/${plannedSets}` },
            { icon: Dumbbell, l: 'Exercícios', v: session.exerciseLogs.length },
            ...(session.guided ? [] : [{ icon: Weight, l: 'Volume', v: format(sessionVolume(session)) }]),
          ].map(({ icon: Icon, l, v }) => (
            <div key={l} className="rounded-xl border border-line bg-bg-2 p-3">
              <Icon className="size-4 text-primary" aria-hidden="true" />
              <dd className="tabular mt-2 text-lg font-semibold text-fg">{v}</dd>
              <dt className="text-xs text-fg-muted">{l}</dt>
            </div>
          ))}
        </dl>
        {session.notes && <p className="mt-5 rounded-lg bg-bg-2 p-3 text-sm text-fg-2">“{session.notes}”</p>}
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
          <History className="size-4 text-primary" aria-hidden="true" /> Planejado × realizado
        </h2>
        <ul className="mt-4 space-y-4">
          {session.exerciseLogs.map((log) => (
            <li key={log.id} className="rounded-xl border border-line bg-bg-2 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium text-fg">{log.exerciseName}</p>
                <p className="text-xs text-fg-muted">
                  Plano: {log.sets.length} × {log.plannedReps ?? '—'}{log.durationSeconds || log.repsPerSide ? '' : ' reps'}{log.plannedWeightKg !== undefined ? ` · ${format(log.plannedWeightKg)}` : ''}
                </p>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {log.sets.map((s) => (
                  <li
                    key={s.id}
                    className={cn('tabular rounded-lg border px-2.5 py-1.5 text-xs', s.completed ? 'border-success/30 bg-success/10 text-fg' : 'border-line text-fg-muted line-through')}
                    title={s.completed ? undefined : 'Não realizada'}
                  >
                    {s.setNumber}ª ·{' '}
                    {log.durationSeconds
                      ? `${log.durationSeconds} s`
                      : `${s.weightKg !== undefined ? `${format(s.weightKg)} × ` : session.guided ? '' : 'livre × '}${s.repsCompleted ?? '—'}${log.repsPerSide ? ' por lado' : session.guided ? ' reps' : ''}`}
                    <span className="sr-only">{s.completed ? ' (realizada)' : ' (não realizada)'}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink to="/progresso">Ver progresso</ButtonLink>
        <ButtonLink to="/" variant="secondary">
          Voltar ao início
        </ButtonLink>
      </div>
    </div>
  )
}
