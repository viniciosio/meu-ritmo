import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import { Archive, ArchiveRestore, ArrowLeft, Copy, Dumbbell, History, Layers, MoreVertical, Pencil, Play, Timer, Trash2 } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { useWeightUnit } from '@/hooks/usePreferences'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, Button, ButtonLink, Card, CardHeader, Dropdown, EmptyState } from '@/components/ui'
import { ExerciseCard } from '@/components/workouts/ExerciseCard'
import { useWorkoutHandlers } from '@/components/workouts/useWorkoutHandlers'
import { formatDate, formatDuration } from '@/lib/date'
import { exerciseName, workoutStats } from '@/services/workouts'
import { workoutCover } from '@/services/workoutCovers'
import { CoverImage } from '@/components/workouts/CoverImage'
import { completedSessions, completedSetCount, sessionVolume } from '@/services/metrics'

export default function WorkoutDetailPage() {
  const { workoutId } = useParams()
  const { workouts, exercises, sessions } = useData()
  const navigate = useNavigate()
  const { start, duplicate, toggleArchive, remove, pending } = useWorkoutHandlers()
  const { format } = useWeightUnit()
  const workout = workouts.find((w) => w.id === workoutId)
  const history = useMemo(
    () => completedSessions(sessions).filter((s) => s.workoutId === workoutId).sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!)),
    [sessions, workoutId],
  )
  const running = sessions.find((s) => s.status === 'in_progress' && s.workoutId === workoutId)

  if (!workout) {
    return (
      <EmptyState
        icon={<Dumbbell />}
        title="Treino não encontrado"
        description="Ele pode ter sido excluído. As sessões já realizadas continuam em Progresso."
        action={<ButtonLink to="/treinos">Voltar para treinos</ButtonLink>}
      />
    )
  }
  const stats = workoutStats(workout)
  const ordered = [...workout.exercises].sort((a, b) => a.order - b.order)

  return (
    <div className="space-y-6">
      <ButtonLink to="/treinos" variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="-ml-2">
        Meus treinos
      </ButtonLink>
      <CoverImage cover={workoutCover(workout, exercises)} eager className="h-44 w-full rounded-card sm:h-60" />
      <PageHeader
        title={workout.name}
        description={
          <>
            {workout.description}
            {workout.source && PROGRAM_BY_ID[workout.source.templateId] && (
              <span className="mt-1 block text-[13px]">
                Criado a partir de{' '}
                <Link to={`/treinos/prontos/${workout.source.templateId}`} className="text-primary hover:underline">
                  {PROGRAM_BY_ID[workout.source.templateId].name}
                </Link>{' '}
                (versão {workout.source.templateVersion}). Suas edições não alteram o programa original.
              </span>
            )}
          </>
        }
        eyebrow={
          <span className="flex flex-wrap gap-1.5">
            {workout.muscleGroup && <Badge tone="primary">{workout.muscleGroup}</Badge>}
            {workout.archivedAt && <Badge>Arquivado</Badge>}
            {workout.demo && <Badge tone="accent">Exemplo</Badge>}
          </span>
        }
        actions={
          <>
            {!workout.archivedAt && (
              <Button leftIcon={<Play className="size-4" />} loading={pending} disabled={!workout.exercises.length} onClick={() => void start(workout)}>
                {running ? 'Continuar sessão' : 'Iniciar treino'}
              </Button>
            )}
            <ButtonLink to={`/treinos/${workout.id}/editar`} variant="secondary" leftIcon={<Pencil className="size-4" />}>
              Editar
            </ButtonLink>
            <Dropdown
              items={[
                { label: 'Duplicar', icon: <Copy />, onSelect: () => void duplicate(workout) },
                workout.archivedAt
                  ? { label: 'Restaurar', icon: <ArchiveRestore />, onSelect: () => void toggleArchive(workout) }
                  : { label: 'Arquivar', icon: <Archive />, onSelect: () => void toggleArchive(workout) },
                { label: 'Excluir', icon: <Trash2 />, danger: true, onSelect: () => void remove(workout, () => navigate('/treinos')) },
              ]}
              trigger={(p) => (
                <Button {...p} variant="secondary" iconOnly aria-label="Mais ações">
                  <MoreVertical className="size-4" />
                </Button>
              )}
            />
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Exercícios" subtitle="Plano da ficha" icon={<Dumbbell />} />
          {ordered.length === 0 ? (
            <EmptyState compact icon={<Dumbbell />} title="Nenhum exercício" description="Edite a ficha para adicionar exercícios." action={<ButtonLink to={`/treinos/${workout.id}/editar`} size="sm">Adicionar exercícios</ButtonLink>} />
          ) : (
            <ol className="mt-5 space-y-3">
              {ordered.map((item, i) => {
                const ex = exercises.find((e) => e.id === item.exerciseId)
                return <ExerciseCard key={item.id} index={i} name={exerciseName(exercises, item.exerciseId)} muscleGroup={ex?.muscleGroup} item={item} />
              })}
            </ol>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { icon: Dumbbell, l: 'Exercícios', v: stats.exercises },
                { icon: Layers, l: 'Séries', v: stats.totalSets },
                { icon: Timer, l: 'Estimado', v: `~${stats.estMinutes}min` },
              ].map(({ icon: Icon, l, v }) => (
                <div key={l} className="rounded-lg bg-bg-2 px-2 py-3">
                  <Icon className="mx-auto mb-1 size-4 text-primary" aria-hidden="true" />
                  <dd className="tabular text-base font-semibold text-fg">{v}</dd>
                  <dt className="text-[11px] text-fg-muted">{l}</dt>
                </div>
              ))}
            </dl>
          </Card>
          <Card className="p-5">
            <CardHeader title="Histórico desta ficha" subtitle={history.length ? `${history.length} sessão(ões)` : undefined} icon={<History />} as="h2" />
            {history.length === 0 ? (
              <p className="mt-4 text-sm text-fg-muted">Nenhuma sessão finalizada ainda.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {history.slice(0, 6).map((s) => (
                  <li key={s.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-fg">{formatDate(s.finishedAt!)}</p>
                      <span className="tabular text-xs text-fg-2">{formatDuration(s.durationSeconds ?? 0)}</span>
                    </div>
                    <p className="tabular mt-0.5 text-xs text-fg-muted">
                      {completedSetCount(s)} séries · volume {format(sessionVolume(s))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
