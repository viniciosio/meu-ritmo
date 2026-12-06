import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, Search, SearchX } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink, Card, EmptyState, Input, Tabs } from '@/components/ui'
import { cn } from '@/lib/cn'
import { PROGRAMS } from '@/catalog/programs'
import type { TrainingLevel, TrainingModality, WorkoutSplit } from '@/catalog/types'
import { filterPrograms, findAddedProgram, type ProgramFilters } from '@/services/readyPrograms'
import { ProgramCard } from './ProgramCard'
import { DraftNotice } from './DraftNotice'
import { HomeCalisthenics } from './HomeCalisthenics'
import { GymCatalog } from './GymCatalog'
import { GymByGroup } from './GymByGroup'
import { BODY_GROUPS, isBodyGroup, type BodyGroup } from '@/services/muscleGroups'

/** Goals in plain words (the catalog's modalities). Level and split are shown on each card instead of filters. */
const GYM_GOALS: [TrainingModality, string][] = [
  ['hypertrophy', 'Ganhar massa'],
  ['weight_loss', 'Emagrecer'],
  ['strength', 'Ficar mais forte'],
  ['conditioning', 'Condicionamento'],
]
const LEVEL_ORDER: Record<TrainingLevel, number> = { beginner: 0, all: 1, intermediate: 2, advanced: 3 }

function chipCls(active: boolean) {
  return cn(
    'inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] transition-colors',
    active ? 'border-primary bg-primary font-medium text-on-primary' : 'border-line-strong text-fg-2 hover:bg-card-hover hover:text-fg',
  )
}

/** Filters live in the URL so the back button and links keep them. */
function useFilters() {
  const [params, setParams] = useSearchParams()
  const filters: ProgramFilters = {
    query: params.get('q') ?? '',
    collection: (params.get('modalidade') as TrainingModality) || '',
    level: (params.get('nivel') as TrainingLevel) || '',
    frequency: params.get('freq') ? Number(params.get('freq')) : null,
    // Main split of the catalog: academia (default) or casa — every program belongs to one of them
    environment: params.get('ambiente') === 'casa' ? 'home' : 'gym',
    split: (params.get('divisao') as WorkoutSplit) || '',
  }
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k))
    setParams(next, { replace: true })
  }
  const env = params.get('ambiente')
  return {
    filters,
    set,
    // Clearing keeps the chosen environment tab
    clear: () => setParams(env ? { ambiente: env } : {}, { replace: true }),
    active: [...params.keys()].some((k) => k !== 'ambiente' && k !== 'grupo'),
    group: isBodyGroup(params.get('grupo')) ? (params.get('grupo') as BodyGroup) : null,
  }
}

export default function ReadyProgramsPage() {
  const data = useData()
  const { filters, set, clear, active, group } = useFilters()
  const results = useMemo(
    () => filterPrograms(PROGRAMS, filters).sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.weeklyFrequency - b.weeklyFrequency),
    [filters],
  )
  const isHome = filters.environment === 'home'
  const envCount = { gym: PROGRAMS.filter((p) => p.environment === 'gym').length, home: PROGRAMS.filter((p) => p.environment === 'home').length }

  return (
    <div className="space-y-6">
      <ButtonLink to="/treinos" variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="-ml-2">
        Meus treinos
      </ButtonLink>
      <PageHeader
        title="Treinos prontos"
        description="Escolha onde vai treinar. Cada programa já vem montado: é só começar ou colocar na sua semana."
      />
      <Tabs
        label="Onde você vai treinar"
        idPrefix="env"
        fullWidth
        className="sm:max-w-md"
        value={isHome ? 'casa' : 'academia'}
        onChange={(v) => set({ ambiente: v === 'casa' ? 'casa' : null, q: null, nivel: null, freq: null, modalidade: null, divisao: null, grupo: null })}
        items={[
          { value: 'academia', label: 'Na academia', count: envCount.gym },
          { value: 'casa', label: 'Em casa', count: envCount.home },
        ]}
      />
      <p className="-mt-3 text-[13px] text-fg-muted">
        {isHome ? 'Calistenia: treinos com o peso do corpo. Siga os passos na ordem.' : 'Siga os passos: cada card mostra o que treinar em cada dia (peito, costas, pernas…).'}
      </p>
      <DraftNotice compact />

      {isHome ? (
        <div id="env-panel" role="tabpanel" aria-labelledby="env-tab-casa">
          <HomeCalisthenics />
        </div>
      ) : (
      <>
      <nav aria-label="O que você quer treinar?" className="space-y-2">
        <p className="text-sm font-medium text-fg">O que você quer treinar?</p>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-thin sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" className={chipCls(!group)} aria-pressed={!group} onClick={() => set({ grupo: null })}>
            Todos os programas
          </button>
          {BODY_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={chipCls(group === g.id)}
              aria-pressed={group === g.id}
              onClick={() => set({ grupo: group === g.id ? null : g.id, q: null, modalidade: null, freq: null, nivel: null, divisao: null })}
            >
              {g.label}
            </button>
          ))}
        </div>
      </nav>

      {group ? (
        <div id="env-panel" role="tabpanel" aria-labelledby="env-tab-academia">
          <GymByGroup group={group} />
        </div>
      ) : (
      <>
      <Card className="space-y-4 p-4 sm:p-5" id="env-panel" role="tabpanel" aria-labelledby={`env-tab-${isHome ? 'casa' : 'academia'}`}>
        <div className="relative">
          <label htmlFor="ready-search" className="sr-only">
            Buscar programa ou exercício
          </label>
          <Input
            id="ready-search"
            type="search"
            leftIcon={<Search />}
            placeholder="Buscar programa ou exercício (ex.: supino)"
            value={filters.query}
            onChange={(e) => set({ q: e.target.value || null })}
          />
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Objetivo">
            <span className="w-full text-xs text-fg-muted sm:w-auto sm:pr-1">Objetivo</span>
            {GYM_GOALS.map(([m, label]) => (
              <button key={m} type="button" className={chipCls(filters.collection === m)} aria-pressed={filters.collection === m} onClick={() => set({ modalidade: filters.collection === m ? null : m })}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dias por semana">
            <span className="w-full text-xs text-fg-muted sm:w-auto sm:pr-1">Dias por semana</span>
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className={chipCls(filters.frequency === n)} aria-pressed={filters.frequency === n} onClick={() => set({ freq: filters.frequency === n ? null : String(n) })}>
                {n} dias
              </button>
            ))}
          </div>
        </div>
      </Card>

      {!active ? (
        <GymCatalog />
      ) : (
      <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-fg-2" aria-live="polite">
          {results.length} {results.length === 1 ? 'programa' : 'programas'}
        </p>
        <Button variant="ghost" size="sm" onClick={clear}>
          Limpar filtros
        </Button>
      </div>

      {results.length === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchX />}
            title="Nenhum programa com esses filtros"
            description="Tente outro objetivo ou outro número de dias."
            action={<Button variant="secondary" onClick={clear}>Limpar filtros</Button>}
          />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((p) => (
            <li key={p.id}>
              <ProgramCard program={p} added={!!findAddedProgram(data, p.id)} showDays />
            </li>
          ))}
        </ul>
      )}
      </>
      )}
      </>
      )}
      </>
      )}
    </div>
  )
}
