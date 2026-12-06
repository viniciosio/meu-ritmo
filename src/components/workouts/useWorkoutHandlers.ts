import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { useConfirm } from '@/components/ui'
import type { Workout } from '@/types'

export function useWorkoutHandlers() {
  const actions = useActions()
  const { sessions } = useData()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { run, pending } = useAsyncAction()

  const start = useCallback(
    async (workout: Workout) => {
      const session = await run(() => actions.startSession(workout.id), { errorTitle: 'Não foi possível iniciar' })
      if (session) navigate(`/treinos/sessao/${session.id}`)
    },
    [actions, navigate, run],
  )

  const duplicate = useCallback(
    async (workout: Workout) => {
      const copy = await run(() => actions.duplicateWorkout(workout.id), { success: 'Treino duplicado' })
      if (copy) navigate(`/treinos/${copy.id}/editar`)
    },
    [actions, navigate, run],
  )

  const toggleArchive = useCallback(
    (workout: Workout) =>
      run(() => actions.setWorkoutArchived(workout.id, !workout.archivedAt), {
        success: workout.archivedAt ? 'Treino restaurado' : 'Treino arquivado',
        successDescription: workout.archivedAt ? undefined : 'Ele continua disponível na aba Arquivados.',
      }),
    [actions, run],
  )

  const remove = useCallback(
    async (workout: Workout, after?: () => void) => {
      const count = sessions.filter((s) => s.workoutId === workout.id && s.status === 'completed').length
      const ok = await confirm({
        title: `Excluir "${workout.name}"?`,
        description:
          count > 0
            ? `A ficha será removida, mas as ${count} sessão(ões) já realizadas continuam no seu histórico. Prefere arquivar?`
            : 'A ficha será removida permanentemente. Itens da rotina ligados a ela serão mantidos sem vínculo.',
        confirmLabel: 'Excluir treino',
        altLabel: workout.archivedAt ? undefined : 'Arquivar',
        tone: 'danger',
      })
      if (ok === 'alt') return void toggleArchive(workout)
      if (!ok) return
      const done = await run(async () => {
        await actions.deleteWorkout(workout.id)
        return true
      }, { success: 'Treino excluído' })
      if (done) after?.()
    },
    [actions, confirm, run, sessions, toggleArchive],
  )

  return { start, duplicate, toggleArchive, remove, pending }
}
