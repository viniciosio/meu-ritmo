import { useEffect, useState } from 'react'
import { ArrowLeftRight, ShieldAlert } from 'lucide-react'
import { Badge, Modal } from '@/components/ui'
import { EXERCISE_BY_ID } from '@/catalog/exercises'
import { EQUIPMENT_LABEL } from '@/catalog/labels'
import { MuscleMapViewer } from '@/components/three/MuscleMapViewer'
import { ExerciseDemo, demoAvailable } from '@/components/three/ExerciseDemo'
import { ExerciseVideo } from '@/components/media/ExerciseVideo'
import { isOwnAnimation, mediaFor } from '@/catalog/exerciseMedia'

function List({ title, items, ordered }: { title: string; items?: string[]; ordered?: boolean }) {
  if (!items?.length) return null
  const L = ordered ? 'ol' : 'ul'
  return (
    <section>
      <h3 className="mb-2 text-sm font-medium text-fg">{title}</h3>
      <L className={ordered ? 'list-decimal space-y-1.5 pl-5 text-sm text-fg-2' : 'list-disc space-y-1.5 pl-5 text-sm text-fg-2'}>
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </L>
    </section>
  )
}

/** Exercise details: execution video, instructions, muscles, safe alternatives. */
export function ExerciseSheet({ exerciseId, onClose }: { exerciseId: string | null; onClose: () => void }) {
  const [current, setCurrent] = useState(exerciseId)
  useEffect(() => setCurrent(exerciseId), [exerciseId])
  const ex = current ? EXERCISE_BY_ID[current] : undefined
  return (
    <Modal open={!!ex} onClose={onClose} title={ex?.name ?? ''} size="lg">
      {ex && (
        <div className="space-y-6" key={ex.id}>
          {ex.description && <p className="text-sm text-fg-2">{ex.description}</p>}
          <div className="flex flex-wrap gap-1.5">
            {ex.muscleLabels?.map((m) => (
              <Badge key={m} tone="neutral">
                {m}
              </Badge>
            ))}
            {ex.equipment.length === 0 ? <Badge>Sem equipamento</Badge> : ex.equipment.map((e) => <Badge key={e}>{EQUIPMENT_LABEL[e]}</Badge>)}
            {ex.optionalEquipment?.map((e) => (
              <Badge key={e} tone="neutral">
                {EQUIPMENT_LABEL[e]} (opcional)
              </Badge>
            ))}
          </div>
          <section>
            <h3 className="mb-2 text-sm font-medium text-fg">Veja e imite o movimento</h3>
            <ExerciseVideo media={mediaFor(ex.id)} exerciseName={ex.name} primary={ex.primaryMuscles} secondary={ex.secondaryMuscles} />
            {/* our own animation: the 3D muscle map stays one tap away, without taking the animation's place */}
            {isOwnAnimation(ex.id) && ex.primaryMuscles.length > 0 && (
              <div className="mt-3">
                <MuscleMapViewer compact primary={ex.primaryMuscles} secondary={ex.secondaryMuscles} exerciseName={ex.name} />
              </div>
            )}
          </section>
          <List title="Como fazer" items={ex.instructions} ordered />
          {ex.householdItems && (
            <section>
              <h3 className="mb-2 text-sm font-medium text-fg">Objetos que podem ajudar</h3>
              {ex.householdItems.length ? (
                <ul className="space-y-2">
                  {ex.householdItems.map((it) => (
                    <li key={it.name} className="rounded-lg border border-line bg-bg-2 p-3">
                      <p className="text-sm font-medium text-fg">{it.name} <span className="font-normal text-fg-muted">(opcional)</span></p>
                      <p className="mt-0.5 text-[13px] text-fg-2">{it.purpose}</p>
                      <p className="mt-1 text-[13px] text-fg-2">
                        <span className="font-medium text-fg">Segurança:</span> {it.safety}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-fg-2">Este exercício não exige objetos nem equipamentos.</p>
              )}
            </section>
          )}
          {/* No clip yet (or only a photo): the stylized 3D map is the visual aid. A purchased video replaces it. */}
          {(mediaFor(ex.id)?.kind ?? 'photo') === 'photo' && ex.primaryMuscles.length > 0 && <MuscleMapViewer primary={ex.primaryMuscles} secondary={ex.secondaryMuscles} exerciseName={ex.name} />}
          {demoAvailable(ex.demo3d) && (
            <section>
              <h3 className="mb-2 text-sm font-medium text-fg">Demonstração 3D</h3>
              <ExerciseDemo asset={ex.demo3d} exerciseName={ex.name} />
            </section>
          )}
          <List title="Erros comuns" items={ex.commonMistakes} />
          <List title={ex.householdItems ? 'Mais fácil' : 'Para facilitar'} items={ex.regressionOptions} />
          <List title={ex.householdItems ? 'Mais desafiador' : 'Para progredir'} items={ex.progressionOptions} />
          {ex.safety?.length ? (
            <aside role="note" aria-label="Cuidados importantes" className="rounded-xl border border-warning/30 bg-warning/5 p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-medium text-fg">
                <ShieldAlert className="size-4 text-warning" aria-hidden="true" /> Cuidados importantes
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-fg-2">
                {ex.safety.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </aside>
          ) : null}
          {ex.alternatives?.length ? (
            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-fg">
                <ArrowLeftRight className="size-4 text-fg-muted" aria-hidden="true" /> Substituições
              </h3>
              <ul className="flex flex-wrap gap-2">
                {ex.alternatives.map((id) => {
                  const alt = EXERCISE_BY_ID[id]
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => setCurrent(id)}
                        className="h-9 rounded-full border border-line-strong px-3.5 text-[13px] text-fg-2 transition-colors hover:bg-card-hover hover:text-fg"
                      >
                        {alt.name}
                        <span className="ml-1.5 text-fg-muted">{alt.equipment.length ? alt.equipment.map((e) => EQUIPMENT_LABEL[e]).join(', ') : 'sem equipamento'}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </Modal>
  )
}
