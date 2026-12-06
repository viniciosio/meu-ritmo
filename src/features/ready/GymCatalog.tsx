import { useData } from '@/store/StoreProvider'
import { GYM_PATH } from '@/catalog/gymPath'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import { findAddedProgram } from '@/services/readyPrograms'
import { ProgramCard } from './ProgramCard'

/**
 * "Na academia" tab without filters: the gym programs as a path (start here → split by muscle group,
 * grouped by days per week → other goals). Each card lists what every day trains.
 */
export function GymCatalog() {
  const data = useData()
  return (
    <ol className="space-y-10">
      {GYM_PATH.map((step, i) => (
        <li key={step.id} aria-labelledby={`gstep-${step.id}`}>
          <div className="mb-4 flex items-start gap-3">
            <span className="tabular grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-sm font-medium text-fg" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h2 id={`gstep-${step.id}`} className="text-base font-semibold text-fg">
                <span className="sr-only">Passo {i + 1}: </span>
                {step.title}
              </h2>
              <p className="max-w-2xl text-[13px] text-fg-2">{step.text}</p>
            </div>
          </div>
          <div className="space-y-6">
            {step.groups.map((g) => {
              const programs = g.programIds.map((id) => PROGRAM_BY_ID[id]).filter(Boolean)
              if (!programs.length) return null
              return (
                <section key={g.id} aria-label={g.title || step.title}>
                  {g.title && <h3 className="mb-2 text-sm font-medium text-fg">{g.title}</h3>}
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {programs.map((p) => (
                      <li key={p.id}>
                        <ProgramCard program={p} added={!!findAddedProgram(data, p.id)} showDays />
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        </li>
      ))}
    </ol>
  )
}
