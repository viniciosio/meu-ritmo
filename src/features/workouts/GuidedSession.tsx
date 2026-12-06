import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Flag, ImageOff, Info, Pause, Play, Timer, Undo2, X } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { beep } from '@/hooks/useReminders'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Badge, Button, ButtonLink, Card, Field, Modal, ProgressBar, Textarea, useConfirm, useToast } from '@/components/ui'
import { RestTimer, type RestState } from '@/components/workouts/RestTimer'
import { ExerciseSheet } from '@/features/ready/ExerciseSheet'
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import { mediaFor } from '@/catalog/exerciseMedia'
import { ExerciseClip } from '@/components/media/ExerciseClip'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import { cn } from '@/lib/cn'
import { formatClock, formatDuration } from '@/lib/date'
import * as g from '@/services/guidedSession'
import type { ExerciseLog, WorkoutSession } from '@/types'

/** "12 repetições", "10 repetições por lado", "20 segundos" */
export function setTarget(log: ExerciseLog): string {
  if (log.durationSeconds) return `${log.durationSeconds} segundos`
  const n = parseInt(String(log.plannedReps ?? ''), 10)
  const reps = Number.isFinite(n) ? `${n} repetições` : String(log.plannedReps ?? '')
  return log.repsPerSide ? `${reps} por lado` : reps
}

function useTick(active: boolean, ms = 250) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [active, ms])
  return now
}

/**
 * Step-by-step session for "Calistenia em casa": one exercise at a time, sets locked to the plan,
 * rest between sets, countdown for timed sets, pause/resume. Everything is saved with the session,
 * so leaving the screen (or closing the app) keeps the progress.
 */
export function GuidedSession({ session }: { session: WorkoutSession }) {
  const { user } = useData()
  const actions = useActions()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const { run, pending } = useAsyncAction()
  const [finishOpen, setFinishOpen] = useState(false)
  const [notes, setNotes] = useState('')
  const [sheetId, setSheetId] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  // The fixed bottom area (rest timer + remaining sets) grows and shrinks: keep the page padded so it never covers content.
  const footerRef = useRef<HTMLDivElement>(null)
  const [footerHeight, setFooterHeight] = useState(176)
  useEffect(() => {
    const el = footerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setFooterHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const paused = !!session.pausedAt
  // Phones: the rest countdown sits inside the exercise card, right above the next set (a fixed bar would cover it).
  const wide = useMediaQuery('(min-width: 640px)')
  const now = useTick(!paused, session.work?.endsAt ? 250 : 1000)
  const progress = g.guidedProgress(session)
  const index = session.guided!.currentLogIndex
  const log = session.exerciseLogs[index]
  const doneSets = log.sets.filter((s) => s.completed).length
  const nextSet = g.nextSetNumber(log)
  const program = PROGRAM_BY_ID[session.guided!.templateId]
  const catalog = log.catalogExerciseId ? EXERCISE_BY_ID[log.catalogExerciseId] : undefined
  const media = log.catalogExerciseId ? mediaFor(log.catalogExerciseId) : undefined
  // Phones: a vertical clip sits beside the exercise name, so the clip and the set button fit on one screen.
  const sideClip = !!media && (media.aspect ?? 0.5625) < 1
  const isPhoto = media?.kind === 'photo'
  const workForThis = session.work?.logId === log.id ? session.work : undefined
  const workLeft = g.timerRemaining(session.work, now)
  const remaining = progress.total - progress.done

  const apply = useCallback(
    (fn: (s: WorkoutSession) => WorkoutSession, failTitle = 'Não foi possível salvar') =>
      actions.patchSession(session.id, fn).catch((err: Error) => {
        toast.error(failTitle, err.message)
        throw err
      }),
    [actions, session.id, toast],
  )

  const complete = useCallback(
    (logId: string) => {
      const target = session.exerciseLogs.find((l) => l.id === logId)!
      const n = g.nextSetNumber(target)
      void apply((s) => g.completeSet(s, logId), 'Não foi possível concluir a série')
        .then(() => {
          const left = progress.total - progress.done - 1
          setAnnounce(
            left === 0
              ? 'Última série concluída. Você pode concluir o treino.'
              : `Série ${n} de ${target.sets.length} de ${target.exerciseName} concluída.${target.restSeconds > 0 ? ` Descanso de ${target.restSeconds} segundos.` : ''}`,
          )
        })
        .catch(() => undefined)
    },
    [apply, session.exerciseLogs, progress.total, progress.done],
  )

  // Timed set reached zero: beep and complete it (once).
  const finishedWork = useRef<number | null>(null)
  useEffect(() => {
    const w = session.work
    if (!w?.endsAt || paused || workLeft > 0 || finishedWork.current === w.endsAt) return
    finishedWork.current = w.endsAt
    if (user.preferences.reminderSound) beep()
    if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200])
    complete(w.logId!)
  }, [session.work, workLeft, paused, user.preferences.reminderSound, complete])

  const togglePause = () => void apply((s) => (paused ? g.resumeSession(s) : g.pauseSession(s))).catch(() => undefined)

  const finish = async () => {
    const done = await run(() => actions.finishSession(session.id, notes), { success: 'Treino concluído', successDescription: 'Sessão salva no histórico.' })
    if (done) setFinishOpen(false)
  }

  const discard = async () => {
    const ok = await confirm({
      title: 'Descartar este treino?',
      description: 'As séries feitas hoje não serão salvas no histórico. Essa ação não pode ser desfeita.',
      confirmLabel: 'Descartar treino',
      tone: 'danger',
    })
    if (!ok) return
    const res = await run(async () => {
      await actions.abandonSession(session.id)
      return true
    }, { success: 'Treino descartado' })
    if (res) navigate(program ? `/treinos/prontos/${program.id}` : '/treinos/prontos?ambiente=casa')
  }

  const restTimer = (
    <RestTimer
      state={(session.rest as RestState | undefined) ?? null}
      onChange={(r) => void apply((s) => g.setRest(s, r)).catch(() => undefined)}
      sound={user.preferences.reminderSound}
      locked={paused}
      onFinished={() => toast.info('Descanso finalizado', 'Hora da próxima série.')}
    />
  )

  return (
    <div className="mx-auto min-w-0 max-w-3xl space-y-5" style={{ paddingBottom: footerHeight + 24 }}>
      <div className="flex items-center justify-between gap-2">
        <ButtonLink
          to={program ? `/treinos/prontos/${program.id}` : '/treinos/prontos?ambiente=casa'}
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft className="size-4" />}
          className="-ml-2"
        >
          Sair <span className="hidden sm:inline">(o progresso fica salvo)</span>
        </ButtonLink>
        <Button variant="ghost" size="sm" leftIcon={<X className="size-4" />} onClick={() => void discard()} className="text-fg-muted hover:text-danger">
          Descartar
        </Button>
      </div>

      {/* Header: program, active time, pause, progress */}
      <div className="sticky top-[68px] z-10 -mx-4 bg-bg/95 px-4 pb-2 pt-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-[72px]">
        <Card className="p-3 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {paused ? (
                <Badge tone="warning">Pausado</Badge>
              ) : (
                <Badge tone="success" icon={<span className="size-1.5 rounded-full bg-success" />}>
                  Em andamento
                </Badge>
              )}
              <h1 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug text-fg sm:mt-2 sm:text-xl">{session.workoutName}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="text-right">
                <p className="sr-only text-xs text-fg-muted sm:not-sr-only">Tempo</p>
                <p className="timer-display text-lg sm:text-2xl" role="timer" aria-label="Tempo de treino">
                  {formatClock(g.activeSeconds(session, new Date(now)))}
                </p>
              </div>
              <Button
                variant={paused ? 'primary' : 'secondary'}
                size="sm"
                leftIcon={paused ? <Play className="size-4" /> : <Pause className="size-4" />}
                onClick={togglePause}
                aria-label={paused ? 'Retomar treino' : 'Pausar treino'}
                className="px-2.5 sm:px-3"
              >
                <span className="hidden sm:inline">{paused ? 'Retomar treino' : 'Pausar treino'}</span>
              </Button>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-3 sm:mt-3">
            <ProgressBar value={progress.done} max={progress.total} label="Séries concluídas" className="flex-1" tone={progress.allDone ? 'success' : 'primary'} />
            <span className="tabular shrink-0 text-sm font-medium text-fg">
              {progress.done}/{progress.total} séries
            </span>
          </div>
        </Card>
      </div>

      {/* Steps: every exercise, where you are, what is done */}
      <nav aria-label="Exercícios do treino" className="-mx-4 max-w-[100vw] overflow-hidden sm:mx-0 sm:max-w-none">
        <ol className="flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-thin sm:flex-wrap sm:px-0">
          {session.exerciseLogs.map((l, i) => {
            const done = g.logDone(l)
            const current = i === index
            return (
              <li key={l.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={current ? 'step' : undefined}
                  onClick={() => void apply((s) => g.selectExercise(s, i)).catch(() => undefined)}
                  className={cn(
                    'relative flex h-10 items-center gap-2 rounded-full border px-3 text-[13px] transition-colors',
                    current ? 'border-primary bg-primary/10 text-fg' : 'border-line-strong text-fg-2 hover:bg-card-hover hover:text-fg',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-5 place-items-center rounded-full text-[11px] tabular',
                      done ? 'bg-success text-bg' : current ? 'bg-primary text-on-primary' : 'bg-bg-2 text-fg-muted',
                    )}
                    aria-hidden="true"
                  >
                    {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="max-w-[160px] truncate">{l.exerciseName}</span>
                  <span className="sr-only">{done ? ' (concluído)' : ` (${l.sets.filter((s) => s.completed).length} de ${l.sets.length} séries)`}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      {progress.allDone ? (
        <Card className="border-success/30 p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden="true" />
          <h2 className="mt-3 text-xl font-semibold text-fg">Todas as séries concluídas</h2>
          <p className="mt-1 text-sm text-fg-2">
            {progress.total} séries em {formatDuration(g.activeSeconds(session, new Date(now)))}. Salve o treino para ele contar no seu progresso.
          </p>
          <Button size="lg" className="mt-5" leftIcon={<Flag className="size-4" />} onClick={() => setFinishOpen(true)}>
            Concluir treino
          </Button>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className={cn('grid gap-0 sm:grid-cols-[220px_minmax(0,1fr)]', sideClip ? 'grid-cols-[40%_minmax(0,1fr)]' : 'grid-cols-1')}>
            {media ? (
              <ExerciseClip
                media={media}
                exerciseName={log.exerciseName}
                className={cn(
                  'sm:row-span-2 sm:aspect-auto sm:h-full sm:min-h-[300px] sm:border-r',
                  sideClip ? 'm-3 mr-0 aspect-[9/16] rounded-lg sm:m-0 sm:rounded-none' : isPhoto ? 'aspect-[16/10] border-b border-line sm:border-b-0' : 'aspect-video border-b border-line sm:border-b-0',
                )}
              />
            ) : catalog?.media?.image ? (
              <img src={catalog.media.image} alt={`Demonstração: ${log.exerciseName}`} className="aspect-[4/3] w-full object-cover sm:row-span-2 sm:aspect-auto sm:h-full" />
            ) : (
              <div className="grid h-24 place-items-center border-b border-line bg-bg-2 text-center sm:row-span-2 sm:h-auto sm:border-b-0 sm:border-r" role="img" aria-label="Imagem demonstrativa ainda não cadastrada">
                <div className="flex items-center justify-center gap-2 px-4 sm:block sm:py-6">
                  <ImageOff className="size-5 shrink-0 text-fg-muted sm:mx-auto sm:size-6" strokeWidth={1.5} aria-hidden="true" />
                  <p className="text-[13px] text-fg-muted sm:mt-2">Demonstração em breve</p>
                </div>
              </div>
            )}
            <div className={cn('min-w-0 p-4 sm:p-6 sm:pb-0', sideClip ? 'self-center' : '')}>
              <p className="text-xs text-fg-muted">
                Exercício {index + 1} de {session.exerciseLogs.length}
              </p>
              <h2 className="mt-1 text-lg font-semibold leading-snug text-fg sm:text-xl">{log.exerciseName}</h2>
              <p className="mt-2 text-sm text-fg-2">
                {nextSet ? (
                  <>
                    <span className="font-medium text-fg">
                      Série {nextSet} de {log.sets.length}
                    </span>{' '}
                    · {setTarget(log)}
                  </>
                ) : (
                  <span className="font-medium text-success">Exercício concluído</span>
                )}
                {log.restSeconds > 0 && <span className="text-fg-muted"> · descanso {log.restSeconds} s</span>}
              </p>

              <ol className="mt-3 flex gap-1.5" aria-label={`${doneSets} de ${log.sets.length} séries concluídas`}>
                {log.sets.map((s) => (
                  <li key={s.id} className={cn('h-2 flex-1 rounded-full', s.completed ? 'bg-primary' : 'bg-bg-2')} aria-hidden="true" />
                ))}
              </ol>
            </div>

            <div className="col-span-full min-w-0 px-4 pb-5 sm:col-span-1 sm:col-start-2 sm:px-6 sm:pb-6">
              {/* Actions */}
              <div className="mt-1 space-y-2 sm:mt-5">
                {!wide && session.rest && <RestTimer {...restTimer.props} compact />}
                {paused ? (
                  <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-fg-2" role="status">
                    Treino pausado. Toque em <strong className="font-medium text-fg">Retomar treino</strong> para continuar.
                  </p>
                ) : !nextSet ? (
                  <Button fullWidth size="lg" rightIcon={<ChevronRight className="size-4" />} onClick={() => void apply((s) => g.selectExercise(s, nextOpen(s, index))).catch(() => undefined)}>
                    Próximo exercício
                  </Button>
                ) : log.durationSeconds ? (
                  workForThis ? (
                    <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 text-center" role="timer" aria-label={`Série em andamento: ${workLeft} segundos restantes`}>
                      <p className="text-xs text-fg-2">Segure até o fim</p>
                      <p className="timer-display mt-1 text-[40px] leading-none">{formatClock(workLeft)}</p>
                      <div className="mt-3 flex justify-center gap-2">
                        <Button size="sm" leftIcon={<Check className="size-4" />} onClick={() => complete(log.id)}>
                          Concluir agora
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => void apply(g.cancelWork).catch(() => undefined)}>
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Button fullWidth size="lg" leftIcon={<Timer className="size-4" />} onClick={() => void apply((s) => g.startWork(s, log.id)).catch(() => undefined)}>
                        Iniciar série {nextSet} · {log.durationSeconds} s
                      </Button>
                      <Button fullWidth variant="ghost" size="sm" onClick={() => complete(log.id)}>
                        Já fiz, marcar série como concluída
                      </Button>
                    </>
                  )
                ) : (
                  <Button fullWidth size="lg" leftIcon={<Check className="size-4" />} onClick={() => complete(log.id)}>
                    Concluir série {nextSet} de {log.sets.length}
                  </Button>
                )}
                {doneSets > 0 && !paused && (
                  <Button variant="ghost" size="sm" leftIcon={<Undo2 className="size-4" />} onClick={() => void apply((s) => g.undoLastSet(s, log.id)).catch(() => undefined)}>
                    Desfazer última série
                  </Button>
                )}
              </div>

              {catalog && (
                <div className="mt-5 border-t border-line pt-4">
                  <h3 className="text-sm font-medium text-fg">Como fazer</h3>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-fg-2">
                    {catalog.instructions.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <Button variant="ghost" size="sm" className="mt-2 -ml-2" leftIcon={<Info className="size-4" />} onClick={() => setSheetId(catalog.id)}>
                    {media && !isPhoto ? 'Vídeo em câmera lenta, adaptações e cuidados' : 'Adaptações e cuidados'}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* Bottom: rest countdown + finish (only when everything is done) */}
      <div ref={footerRef} className="fixed inset-x-0 bottom-[64px] z-20 px-4 pb-3 md:bottom-0 md:left-[76px] md:pb-6 lg:left-[248px]">
        <div className="safe-bottom mx-auto max-w-3xl space-y-2">
          {wide && restTimer}
          {!progress.allDone && (
            <div className={'hidden items-center gap-3 rounded-card border border-line bg-surface/95 p-2 pl-4 shadow-pop backdrop-blur sm:flex'}>
              <p className="min-w-0 flex-1 text-[13px] text-fg-2">
                Faltam <span className="tabular font-medium text-fg">{remaining}</span> {remaining === 1 ? 'série' : 'séries'} para concluir o treino
              </p>
              <Button size="sm" variant="secondary" disabled leftIcon={<Flag className="size-4" />} aria-describedby={undefined}>
                Concluir treino
              </Button>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        dismissible={!pending}
        title="Concluir treino"
        description="A sessão será salva no histórico e o seu progresso será atualizado."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFinishOpen(false)}>
              Voltar
            </Button>
            <Button onClick={() => void finish()} loading={pending} disabled={!progress.allDone}>
              Salvar treino
            </Button>
          </>
        }
      >
        <Field label="Como foi o treino?" optional>
          {(p) => <Textarea {...p} rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Energia, dores, ajustes para a próxima…" />}
        </Field>
      </Modal>

      <ExerciseSheet exerciseId={sheetId} onClose={() => setSheetId(null)} />
    </div>
  )
}

function nextOpen(s: WorkoutSession, from: number): number {
  const logs = s.exerciseLogs
  for (let i = from + 1; i < logs.length; i++) if (!g.logDone(logs[i])) return i
  for (let i = 0; i < from; i++) if (!g.logDone(logs[i])) return i
  return from
}
