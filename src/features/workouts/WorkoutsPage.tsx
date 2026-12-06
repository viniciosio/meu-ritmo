import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Dumbbell, LibraryBig, Play, Plus } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink, Card, EmptyState, Select, Tabs } from '@/components/ui'
import { WorkoutCard } from '@/components/workouts/WorkoutCard'
import { completedSessions } from '@/services/metrics'
import { sessionProgress } from '@/services/sessions'

export default function WorkoutsPage() {
  const { workouts, sessions } = useData()
  const [params, setParams] = useSearchParams()
  const tab = params.get('aba') === 'arquivados' ? 'arquivados' : 'ativos'
  const [group, setGroup] = useState('')
  const running = sessions.find((s) => s.status === 'in_progress')

  const lastDone = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of completedSessions(sessions)) {
      if (!s.workoutId) continue
      const prev = map.get(s.workoutId)
      if (!prev || s.finishedAt! > prev) map.set(s.workoutId, s.finishedAt!)
    }
    return map
  }, [sessions])

  const active = workouts.filter((w) => !w.archivedAt)
  const archived = workouts.filter((w) => w.archivedAt)
  const list = (tab === 'ativos' ? active : archived)
    .filter((w) => !group || w.muscleGroup === group)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const groups = [...new Set(workouts.map((w) => w.muscleGroup).filter(Boolean) as string[])].sort()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meus treinos"
        description="Suas fichas de treino. Inicie uma sessão para registrar o que foi realmente executado."
        actions={
          <>
            <ButtonLink to="/treinos/novo" leftIcon={<Plus className="size-4" />}>
              Novo treino
            </ButtonLink>
            <ButtonLink to="/treinos/prontos" variant="secondary" leftIcon={<LibraryBig className="size-4" />}>
              Treinos prontos
            </ButtonLink>
          </>
        }
      />

      {running && (
        <Card className="flex flex-col gap-3 border-primary/35 bg-primary/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-primary text-on-primary">
              <Play className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-fg">Sessão em andamento: {running.workoutName}</p>
              <p className="text-xs text-fg-2">
                {sessionProgress(running).done} de {sessionProgress(running).total} séries concluídas
              </p>
            </div>
          </div>
          <ButtonLink to={`/treinos/sessao/${running.id}`}>Continuar</ButtonLink>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          label="Fichas"
          idPrefix="workouts"
          value={tab}
          onChange={(v) => setParams(v === 'ativos' ? {} : { aba: v }, { replace: true })}
          items={[
            { value: 'ativos', label: 'Ativos', count: active.length },
            { value: 'arquivados', label: 'Arquivados', count: archived.length },
          ]}
        />
        {groups.length > 0 && (
          <div className="sm:w-56">
            <label htmlFor="wk-group" className="sr-only">
              Filtrar por grupo muscular
            </label>
            <Select id="wk-group" className="h-10" value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Todos os grupos" options={groups.map((g) => ({ value: g, label: g }))} />
          </div>
        )}
      </div>

      <div id="workouts-panel" role="tabpanel" aria-labelledby={`workouts-tab-${tab}`}>
        {list.length === 0 ? (
          <Card>
            {tab === 'ativos' && workouts.length === 0 ? (
              <EmptyState
                icon={<Dumbbell />}
                title="Nenhum treino criado"
                description="Monte sua primeira ficha ou comece por um programa pronto e personalize depois."
                action={
                  <>
                    <ButtonLink to="/treinos/novo" leftIcon={<Plus className="size-4" />}>Criar primeiro treino</ButtonLink>
                    <ButtonLink to="/treinos/prontos" variant="secondary" leftIcon={<LibraryBig className="size-4" />}>Ver treinos prontos</ButtonLink>
                  </>
                }
              />
            ) : (
              <EmptyState
                icon={<Dumbbell />}
                title={tab === 'arquivados' ? 'Nenhum treino arquivado' : 'Nenhum treino neste filtro'}
                description={tab === 'arquivados' ? 'Treinos arquivados saem da lista principal, mas mantêm o histórico.' : 'Troque o grupo muscular ou crie um novo treino.'}
              />
            )}
          </Card>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((w) => (
              <li key={w.id} className="flex">
                <div className="w-full [&>*]:h-full">
                  <WorkoutCard workout={w} lastDoneAt={lastDone.get(w.id)} running={running?.workoutId === w.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
