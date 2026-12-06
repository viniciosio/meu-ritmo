import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, CheckCircle2, ChevronRight, Clock, Dumbbell, Home, ImageOff, Layers, ListChecks, Package, Play, Plus, ShieldCheck, Target } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { HOME_PATH, calId } from '@/catalog/calisthenics'
import { guidedProgress } from '@/services/guidedSession'
import { Badge, Button, ButtonLink, Card, EmptyState, Tabs } from '@/components/ui'
import { CoverImage } from '@/components/workouts/CoverImage'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import { mediaFor, stillOf } from '@/catalog/exerciseMedia'
import { mediaUrl } from '@/components/media/ExerciseVideo'
import { ENVIRONMENT_LABEL, EQUIPMENT_LABEL, LEVEL_LABEL, MODALITY_LABEL, SPLIT_LABEL, WEEKDAY_SHORT } from '@/catalog/labels'
import { findAddedProgram, formatPrescription, formatRest, optionalEquipment, requiredEquipment, weeklyPlan } from '@/services/readyPrograms'
import { formatDate } from '@/lib/date'
import { programCover, frequencyLabel } from './ProgramCard'
import { DraftNotice } from './DraftNotice'
import { ExerciseSheet } from './ExerciseSheet'
import { AddProgramModal } from './AddProgramModal'

/** Thumbnail for an exercise row: the licensed video's poster, else the package image. */
function thumbOf(exerciseId: string, image: string | null | undefined): string | undefined {
  const still = stillOf(mediaFor(exerciseId))
  return still ? mediaUrl(still) : image ?? undefined
}

export default function ReadyProgramDetailPage() {
  const { programId } = useParams()
  const data = useData()
  const program = programId ? PROGRAM_BY_ID[programId] : undefined
  // `?dia=c` opens a given day (links from "O que você quer treinar?")
  const [params] = useSearchParams()
  const [dayId, setDayId] = useState(program?.days.find((d) => d.id === params.get('dia'))?.id ?? program?.days[0].id ?? '')
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  const linkedDay = params.get('dia')
  useEffect(() => {
    if (linkedDay) document.getElementById('program-days')?.scrollIntoView({ block: 'start' })
  }, [linkedDay])
  const [adding, setAdding] = useState(false)
  const actions = useActions()
  const navigate = useNavigate()
  const { run, pending } = useAsyncAction()

  if (!program) {
    return (
      <EmptyState
        icon={<Dumbbell />}
        title="Programa não encontrado"
        description="Ele pode ter sido removido do catálogo."
        action={<ButtonLink to="/treinos/prontos">Ver treinos prontos</ButtonLink>}
      />
    )
  }

  const added = findAddedProgram(data, program.id)
  const req = requiredEquipment(program)
  const opt = optionalEquipment(program)
  const day = program.days.find((d) => d.id === dayId) ?? program.days[0]
  const plan = weeklyPlan(program)
  const guided = program.sessionMode === 'guided'
  const running = data.sessions.find((x) => x.status === 'in_progress' && x.guided?.templateId === program.id)
  const runningProgress = running ? guidedProgress(running) : undefined
  const step = guided ? HOME_PATH.find((st) => st.programIds.map(calId).includes(program.id)) : undefined
  const totalSets = day.exercises.reduce((n, pe) => n + pe.sets, 0)
  const backTo = program.environment === 'home' ? '/treinos/prontos?ambiente=casa' : '/treinos/prontos'

  const start = async () => {
    const session = await run(() => actions.startProgramSession(program.id), { errorTitle: 'Não foi possível começar' })
    if (session) navigate(`/treinos/sessao/${session.id}`)
  }

  const facts = guided
    ? [
        { icon: Layers, label: 'Nível', value: LEVEL_LABEL[program.level] },
        { icon: CalendarDays, label: 'Frequência sugerida', value: frequencyLabel(program) },
        { icon: Clock, label: 'Duração', value: `cerca de ${program.estimatedMinutesPerSession} min` },
        { icon: ListChecks, label: 'Treino', value: `${day.exercises.length} exercícios · ${totalSets} séries` },
      ]
    : [
    { icon: Target, label: 'Objetivo', value: MODALITY_LABEL[program.modality] },
    { icon: Layers, label: 'Nível', value: LEVEL_LABEL[program.level] },
    { icon: CalendarDays, label: 'Frequência', value: frequencyLabel(program) },
    { icon: Clock, label: 'Duração', value: `cerca de ${program.estimatedMinutesPerSession} min` },
    { icon: Home, label: 'Ambiente', value: ENVIRONMENT_LABEL[program.environment] },
    { icon: Dumbbell, label: 'Divisão', value: SPLIT_LABEL[program.split] },
      ]

  return (
    <div className="space-y-6">
      <ButtonLink to={backTo} variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="-ml-2">
        {program.environment === 'home' ? 'Treinos em casa' : 'Treinos prontos'}
      </ButtonLink>

      <Card className="overflow-hidden">
        <CoverImage cover={programCover(program)} eager className="h-44 w-full sm:h-56" />
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge tone="warning">Rascunho</Badge>
              <Badge>Versão {program.version}</Badge>
              {added && <Badge tone="success" icon={<CheckCircle2 />}>Adicionado em {formatDate(added.addedAt)}</Badge>}
            </div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.01em] text-fg sm:text-[30px]">{program.name}</h1>
            {program.subtitle && <p className="mt-0.5 text-sm text-fg-muted">{program.subtitle}</p>}
            <p className="mt-1.5 max-w-2xl text-sm text-fg-2">{program.objective ?? program.description}</p>
          </div>
          {guided ? (
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
              <Button size="lg" leftIcon={<Play className="size-4" />} onClick={() => void start()} loading={pending}>
                {running ? `Continuar treino · ${runningProgress!.done}/${runningProgress!.total}` : 'Começar treino'}
              </Button>
              <Button size="lg" variant="secondary" leftIcon={<CalendarDays className="size-4" />} onClick={() => setAdding(true)}>
                {added ? 'Adicionar de novo à semana' : 'Colocar na minha semana'}
              </Button>
            </div>
          ) : (
          <div className="flex flex-wrap gap-2">
            {added && (
              <ButtonLink to="/treinos" variant="secondary">
                Ver meus treinos
              </ButtonLink>
            )}
            <Button leftIcon={<Plus className="size-4" />} onClick={() => setAdding(true)} variant={added ? 'secondary' : 'primary'}>
              {added ? 'Adicionar outra cópia' : 'Adicionar aos meus treinos'}
            </Button>
          </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="p-5 sm:p-6">
            <h2 className="text-base font-semibold text-fg">Semana sugerida</h2>
            {guided ? (
              <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Divisão semanal">
                {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                  const slot = plan.find((p) => p.weekday === wd)
                  return (
                    <li key={wd} className={`rounded-lg border px-1 py-2 text-center ${slot ? 'border-line-strong bg-card-hover' : 'border-line bg-bg-2'}`}>
                      <span className="block text-[11px] text-fg-muted">{WEEKDAY_SHORT[wd]}</span>
                      <span className={`mt-0.5 block truncate text-[13px] ${slot ? 'font-medium text-fg' : 'text-fg-muted'}`}>{slot ? slot.day.label : 'Descanso'}</span>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <ol className="mt-4 divide-y divide-line rounded-xl border border-line" aria-label="Divisão semanal">
                {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                  const slot = plan.find((p) => p.weekday === wd)
                  return (
                    <li key={wd} className="grid grid-cols-[44px_minmax(0,auto)_1fr] items-baseline gap-3 px-4 py-2 text-sm">
                      <span className="text-xs text-fg-muted">{WEEKDAY_SHORT[wd]}</span>
                      {slot ? (
                        <>
                          <span className="whitespace-nowrap text-xs text-fg-2">Treino {slot.day.label}</span>
                          <span className="min-w-0 font-medium text-fg">{slot.day.focus}</span>
                        </>
                      ) : (
                        <span className="col-span-2 text-fg-muted">Descanso</span>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
            {step && <p className="mt-3 text-sm text-fg-2">{step.text}</p>}
            {program.frequencyOptions && <p className="mt-3 text-xs text-fg-muted">Frequência configurável: {program.frequencyOptions.join(', ')} dias por semana. Você escolhe ao adicionar.</p>}
          </Card>

          <Card className="scroll-mt-24 p-5 sm:p-6" id="program-days">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-fg">{guided ? 'Seu treino' : 'Treinos'}</h2>
              {program.days.length > 1 && (
                <Tabs label="Dia do programa" idPrefix="pday" value={day.id} onChange={setDayId} items={program.days.map((d) => ({ value: d.id, label: d.focus && d.focus !== d.label ? `${d.label} · ${d.focus}` : d.label }))} />
              )}
            </div>
            <div id="pday-panel" role="tabpanel" aria-labelledby={`pday-tab-${day.id}`} className="mt-4">
              {!guided && (
                <p className="mb-3 text-sm text-fg-2">
                  {day.label} · {day.focus}
                </p>
              )}
              <ol className="divide-y divide-line rounded-xl border border-line">
                {day.exercises.map((pe) => {
                  const ex = EXERCISE_BY_ID[pe.exerciseId]
                  return (
                    <li key={pe.order}>
                      <button
                        type="button"
                        onClick={() => setExerciseId(ex.id)}
                        className={`grid w-full grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-card-hover focus-visible:bg-card-hover`}
                        aria-label={`${ex.name}: ${formatPrescription(pe)}, descanso ${formatRest(pe.restSeconds)}. Ver detalhes`}
                      >
                        {thumbOf(ex.id, ex.media?.image) ? (
                            <span className="relative block size-11">
                              <img src={thumbOf(ex.id, ex.media?.image)} alt="" className="size-11 rounded-lg border border-line object-cover" />
                              {mediaFor(ex.id) && mediaFor(ex.id)!.kind !== 'photo' && (
                                <span className="absolute bottom-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-bg/85 text-fg">
                                  <Play className="size-2.5" fill="currentColor" aria-hidden="true" />
                                </span>
                              )}
                              <span className="tabular absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-card text-[11px] text-fg-2 ring-1 ring-line">{pe.order}</span>
                            </span>
                          ) : (
                            <span className="relative grid size-11 place-items-center rounded-lg border border-line bg-bg-2" title="Demonstração em breve">
                              <ImageOff className="size-4 text-fg-muted" strokeWidth={1.5} aria-hidden="true" />
                              <span className="tabular absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-card text-[11px] text-fg-2 ring-1 ring-line">{pe.order}</span>
                            </span>
                          )}
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-fg sm:truncate">{ex.name}</span>
                          <span className="block text-xs text-fg-muted">
                            <span className="tabular text-fg-2 sm:hidden">{formatPrescription(pe)} · </span>
                            Descanso {formatRest(pe.restSeconds)}
                            {pe.notes ? ` · ${pe.notes}` : ''}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="tabular hidden text-sm text-fg sm:inline">{formatPrescription(pe)}</span>
                          <ChevronRight className="size-4 text-fg-muted" aria-hidden="true" />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
              <p className="mt-3 text-xs text-fg-muted">
                {guided ? 'Toque em um exercício para ver a demonstração, como fazer, adaptações e cuidados.' : 'Toque em um exercício para ver a demonstração, as instruções, os músculos e as substituições.'}
                {day.exercises.some((pe) => !thumbOf(pe.exerciseId, EXERCISE_BY_ID[pe.exerciseId]?.media?.image)) && ' Sem foto ainda: siga os passos de "Como fazer".'}
              </p>
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <dl className="grid grid-cols-2 gap-4">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label}>
                  <dt className="flex items-center gap-1.5 text-xs text-fg-muted">
                    <Icon className="size-3.5" aria-hidden="true" /> {label}
                  </dt>
                  <dd className="mt-0.5 text-sm text-fg">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-fg">Equipamentos</h2>
            <p className="mt-2 text-sm text-fg-2">{req.length ? req.map((e) => EQUIPMENT_LABEL[e]).join(', ') : 'Nenhum equipamento necessário'}</p>
            {opt.length > 0 && <p className="mt-1 text-xs text-fg-muted">Opcional: {opt.map((e) => EQUIPMENT_LABEL[e]).join(', ')}</p>}
            {guided && !program.optionalObjects?.length && <p className="mt-1 text-xs text-fg-muted">Objetos da casa sugeridos nos exercícios são opcionais.</p>}
          </Card>
          {program.optionalObjects?.length ? (
            <Card className="p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                <Package className="size-4 text-fg-muted" aria-hidden="true" /> Objetos opcionais
              </h2>
              <ul className="mt-2 space-y-2.5">
                {program.optionalObjects.map((o) => (
                  <li key={o.name}>
                    <p className="text-sm font-medium text-fg">{o.name}</p>
                    <p className="text-[13px] text-fg-2">{o.usage}</p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          {program.safetyNotes?.length ? (
            <Card className="p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                <ShieldCheck className="size-4 text-fg-muted" aria-hidden="true" /> {guided ? 'Cuidados importantes' : 'Segurança e adaptação'}
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-fg-2">
                {program.safetyNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Card>
          ) : null}
          <DraftNotice />
        </aside>
      </div>

      <ExerciseSheet exerciseId={exerciseId} onClose={() => setExerciseId(null)} />
      <AddProgramModal program={program} open={adding} onClose={() => setAdding(false)} />
      <p className="text-xs text-fg-muted">
        {guided ? 'Colocou na semana? A ficha fica em ' : 'Já adicionou? As fichas ficam em '}
        <Link to="/treinos" className="text-primary hover:underline">Meus treinos</Link>
        {guided ? ' e o treino aparece na sua rotina nos dias escolhidos.' : ', onde você personaliza e inicia como qualquer outro treino.'}
      </p>
    </div>
  )
}
