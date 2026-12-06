import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Clock, History, Home, ListChecks, PlayCircle } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { CoverImage } from '@/components/workouts/CoverImage'
import { EQUIPMENT_LABEL, LEVEL_LABEL, SPLIT_LABEL } from '@/catalog/labels'
import type { TrainingProgramTemplate } from '@/catalog/types'
import { programCover } from '@/services/workoutCovers'
import { daySummary, frequenciesOf, joinLabels, requiredEquipment } from '@/services/readyPrograms'
import { formatDate } from '@/lib/date'

export { programCover }

/** "Sem equipamento" or the short list of required home equipment. */
export function equipmentSummary(p: TrainingProgramTemplate) {
  const req = requiredEquipment(p)
  return req.length ? req.map((e) => EQUIPMENT_LABEL[e]).join(' + ') : 'Sem equipamento'
}

export function frequencyLabel(p: TrainingProgramTemplate) {
  const f = frequenciesOf(p)
  return f.length > 1 ? `${Math.min(...f)} a ${Math.max(...f)} dias/semana` : `${f[0]} ${f[0] === 1 ? 'dia' : 'dias'}/semana`
}

/** What the user already did with a program (home tab). */
export interface ProgramStatus {
  inProgress: boolean
  timesDone: number
  lastDone?: string
}

interface Props {
  program: TrainingProgramTemplate
  added: boolean
  status?: ProgramStatus
  /** Show what each day trains ("A · Peito e tríceps") — gym tab. */
  showDays?: boolean
}

export function ProgramCard({ program, added, status, showDays }: Props) {
  const guided = program.sessionMode === 'guided'
  const exercises = program.days[0].exercises.length
  return (
    <Card interactive className="group relative flex h-full flex-col overflow-hidden">
      <CoverImage cover={programCover(program)} className={showDays ? 'aspect-[21/9] w-full' : 'aspect-[16/9] w-full'} />
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {status?.inProgress && (
            <Badge tone="primary" icon={<PlayCircle />}>
              Em andamento
            </Badge>
          )}
          {program.environment === 'home' && !guided && (
            <Badge tone="primary" icon={<Home />}>
              {equipmentSummary(program)}
            </Badge>
          )}
          <Badge>{LEVEL_LABEL[program.level]}</Badge>
          {guided ? <Badge>Peso do corpo</Badge> : <Badge>{SPLIT_LABEL[program.split]}</Badge>}
          {added && (
            <Badge tone="success" icon={<CheckCircle2 />}>
              Adicionado
            </Badge>
          )}
        </div>
        <Link
          to={`/treinos/prontos/${program.id}`}
          className="text-base font-semibold text-fg after:absolute after:inset-0 after:rounded-card hover:text-primary focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
        >
          {program.name}
        </Link>
        {guided && program.subtitle && <p className="text-[13px] text-fg-muted">{program.subtitle}</p>}
        <p className="mt-1 line-clamp-2 text-[13px] text-fg-2">{program.objective ?? program.description}</p>
        {showDays && (
          <dl className="mt-3 divide-y divide-line rounded-lg border border-line text-[13px]" aria-label="O que treinar em cada dia">
            {daySummary(program).map((d) => (
              <div key={d.labels.join()} className="grid grid-cols-[minmax(0,auto)_1fr] items-baseline gap-3 px-3 py-1.5">
                <dt className="whitespace-nowrap text-xs text-fg-muted">{d.labels.length > 1 ? `Treinos ${joinLabels(d.labels)}` : `Treino ${d.labels[0]}`}</dt>
                <dd className="min-w-0 font-medium text-fg">{d.focus}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" /> {frequencyLabel(program)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" /> cerca de {program.estimatedMinutesPerSession} min
          </span>
          {guided && (
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="size-3.5" aria-hidden="true" /> {exercises} exercícios
            </span>
          )}
        </div>
        {status && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-fg-2">
            <History className="size-3.5 text-fg-muted" aria-hidden="true" />
            {status.timesDone > 0
              ? `Feito ${status.timesDone} ${status.timesDone === 1 ? 'vez' : 'vezes'} · último em ${formatDate(status.lastDone!)}`
              : 'Ainda não feito'}
          </p>
        )}
      </div>
    </Card>
  )
}
