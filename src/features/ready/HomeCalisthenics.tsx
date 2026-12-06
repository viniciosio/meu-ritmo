import { Link } from 'react-router-dom'
import { Play, ShieldCheck } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { ButtonLink, Card } from '@/components/ui'
import { CALISTHENICS_INFO, CALISTHENICS_EXERCISES, HOME_PATH, HOME_SAFETY, homePathProgramIds } from '@/catalog/calisthenics'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import { guidedProgress } from '@/services/guidedSession'
import { findAddedProgram } from '@/services/readyPrograms'
import type { FytroData } from '@/types'
import { ProgramCard, type ProgramStatus } from './ProgramCard'

/** Completed sessions of a program: started from the catalog or from the user's copy. */
function statusOf(data: FytroData, programId: string): ProgramStatus {
  const copyIds = new Set(data.workouts.filter((w) => w.source?.templateId === programId).map((w) => w.id))
  const belongs = (s: FytroData['sessions'][number]) => s.guided?.templateId === programId || (!!s.workoutId && copyIds.has(s.workoutId))
  const done = data.sessions.filter((s) => s.status === 'completed' && belongs(s)).sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))
  return {
    inProgress: data.sessions.some((s) => s.status === 'in_progress' && belongs(s)),
    timesDone: done.length,
    lastDone: done[0]?.finishedAt,
  }
}

/**
 * "Em casa" tab: the calisthenics programs as a path (start here → by region → next level), so a
 * beginner always knows what to do first. No filters: five programs fit on one screen.
 */
export function HomeCalisthenics() {
  const data = useData()
  const running = data.sessions.find((s) => s.status === 'in_progress' && s.guided && PROGRAM_BY_ID[s.guided.templateId]?.environment === 'home')
  const runningProgress = running ? guidedProgress(running) : undefined

  return (
    <div className="space-y-8">
      {running && (
        <Card className="flex flex-col gap-3 border-primary/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-xs text-fg-muted">Treino em andamento</p>
            <p className="text-base font-semibold text-fg">{running.workoutName}</p>
            <p className="text-[13px] text-fg-2">
              {runningProgress!.done} de {runningProgress!.total} séries feitas. Seu progresso está salvo.
            </p>
          </div>
          <ButtonLink to={`/treinos/sessao/${running.id}`} leftIcon={<Play className="size-4" />}>
            Continuar treino
          </ButtonLink>
        </Card>
      )}

      <section aria-labelledby="cal-title">
        <h2 id="cal-title" className="text-lg font-semibold text-fg">
          {CALISTHENICS_INFO.name}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-fg-2">{CALISTHENICS_INFO.description}</p>
      </section>

      <ol className="space-y-8">
        {HOME_PATH.map((step, i) => {
          const programs = homePathProgramIds(step)
            .map((id) => PROGRAM_BY_ID[id])
            .filter(Boolean)
          if (!programs.length) return null
          return (
            <li key={step.id} aria-labelledby={`step-${step.id}`}>
              <div className="mb-3 flex items-start gap-3">
                <span className="tabular grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-sm font-medium text-fg" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3 id={`step-${step.id}`} className="text-base font-semibold text-fg">
                    <span className="sr-only">Passo {i + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="text-[13px] text-fg-2">{step.text}</p>
                </div>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {programs.map((p) => (
                  <li key={p.id}>
                    <ProgramCard program={p} added={!!findAddedProgram(data, p.id)} status={statusOf(data, p.id)} />
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>

      <Card className="p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-fg">
          <ShieldCheck className="size-4 text-fg-muted" aria-hidden="true" /> Antes de treinar em casa
        </h2>
        <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-[13px] text-fg-2 sm:grid-cols-2">
          {HOME_SAFETY.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-[7px] size-1 shrink-0 rounded-full bg-fg-muted" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-xs text-fg-muted">
        {CALISTHENICS_EXERCISES.length} exercícios no catálogo de calistenia. As imagens demonstrativas ainda serão cadastradas.{' '}
        {data.sessions.some((s) => s.status === 'completed' && s.guided) && (
          <Link to="/progresso#historico" className="text-primary hover:underline">
            Ver histórico
          </Link>
        )}
      </p>
    </div>
  )
}

