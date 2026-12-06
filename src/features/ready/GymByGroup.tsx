import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Clock, Home, ImageOff, ListChecks } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { PROGRAM_BY_ID, PROGRAMS } from '@/catalog/programs'
import { EQUIPMENT_LABEL, LEVEL_LABEL } from '@/catalog/labels'
import { mediaFor, stillOf } from '@/catalog/exerciseMedia'
import { mediaUrl } from '@/components/media/ExerciseVideo'
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import { BODY_GROUPS, HOME_PROGRAM_FOR_GROUP, daysForGroup, exercisesForGroup, groupOfExercise, type BodyGroup } from '@/services/muscleGroups'
import { frequencyLabel } from './ProgramCard'
import { ExerciseSheet } from './ExerciseSheet'

const GYM = PROGRAMS.filter((p) => p.environment === 'gym')

/**
 * Gym catalog by body part: every program day that trains the group ("Treino A · Peito e tríceps"), linking
 * straight to that day, and the group's exercises with their instructions.
 */
export function GymByGroup({ group }: { group: BodyGroup }) {
  const [sheet, setSheet] = useState<string | null>(null)
  const meta = BODY_GROUPS.find((g) => g.id === group)!
  const days = daysForGroup(GYM, group)
  const exercises = exercisesForGroup(GYM, group)
  const home = PROGRAM_BY_ID[HOME_PROGRAM_FOR_GROUP[group]]

  return (
    <div className="space-y-8">
      <section aria-labelledby="group-days">
        <h2 id="group-days" className="text-lg font-semibold text-fg">
          {meta.title}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-fg-2">
          {days.length
            ? `${days.length} ${days.length === 1 ? 'dia de treino' : 'dias de treino'} com ${meta.label.toLowerCase()} nos programas da academia. Os mais focados aparecem primeiro. Toque para ver os exercícios do dia.`
            : `Nenhum programa da academia tem um dia só de ${meta.label.toLowerCase()}.`}
        </p>
        {days.length > 0 && (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {days.map(({ program, day, count }) => {
              const names = day.exercises.map((pe) => EXERCISE_BY_ID[pe.exerciseId]).filter((ex) => groupOfExercise(ex) === group).map((ex) => ex.name)
              return (
                <li key={`${program.id}-${day.id}`}>
                  <Card interactive className="group relative flex h-full flex-col p-4">
                    <p className="text-xs text-fg-muted">{program.name}</p>
                    <Link
                      to={`/treinos/prontos/${program.id}?dia=${day.id}`}
                      className="mt-1 text-base font-semibold text-fg after:absolute after:inset-0 after:rounded-card hover:text-primary focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
                    >
                      Treino {day.label} · {day.focus}
                    </Link>
                    <p className="mt-2 line-clamp-2 text-[13px] text-fg-2">
                      {meta.label}: {names.join(', ')}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-xs text-fg-muted">
                      <Badge>{LEVEL_LABEL[program.level]}</Badge>
                      <span className="inline-flex items-center gap-1.5">
                        <ListChecks className="size-3.5" aria-hidden="true" /> {count} de {day.exercises.length} exercícios
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" aria-hidden="true" /> {program.estimatedMinutesPerSession} min
                      </span>
                      <span>{frequencyLabel(program)}</span>
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="group-exercises">
        <h2 id="group-exercises" className="text-base font-semibold text-fg">
          Exercícios de {meta.label.toLowerCase()}
        </h2>
        <p className="mt-1 text-[13px] text-fg-2">Toque em um exercício para ver como fazer, os músculos e as substituições.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {exercises.map((ex) => {
            const still = stillOf(mediaFor(ex.id))
            return (
              <li key={ex.id}>
                <button
                  type="button"
                  onClick={() => setSheet(ex.id)}
                  className="flex w-full items-center gap-3 rounded-card border border-line bg-card p-2.5 pr-3 text-left transition-colors hover:bg-card-hover"
                  aria-label={`${ex.name}: ver como fazer`}
                >
                  {still ? (
                    <img src={mediaUrl(still)} alt="" className="size-12 shrink-0 rounded-lg object-cover" loading="lazy" />
                  ) : (
                    <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-line bg-bg-2" title="Demonstração em breve">
                      <ImageOff className="size-4 text-fg-muted" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">{ex.name}</span>
                    <span className="block truncate text-xs text-fg-muted">
                      {ex.equipment.length ? ex.equipment.map((e) => EQUIPMENT_LABEL[e]).join(', ') : 'Peso do corpo'}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {home && (
        <Card className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-fg-2">
            <Home className="size-4 text-fg-muted" aria-hidden="true" /> Sem academia hoje? Em casa: <span className="font-medium text-fg">{home.name}</span>
          </p>
          <Link to={`/treinos/prontos/${home.id}`} className="text-sm font-medium text-primary hover:underline">
            Ver treino em casa
          </Link>
        </Card>
      )}

      <ExerciseSheet exerciseId={sheet} onClose={() => setSheet(null)} />
    </div>
  )
}
