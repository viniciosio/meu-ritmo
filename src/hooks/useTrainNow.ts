import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useActions, useData } from '@/store/StoreProvider'
import { useToast } from '@/components/ui/Toast'
import { toDateKey } from '@/lib/date'
import { expandSchedule } from '@/services/schedule'
import { completedSessions } from '@/services/metrics'

export type TrainNowMode = 'continue' | 'start' | 'choose'

/**
 * The single "Treinar agora" action: continue the running session, start today's planned
 * workout, or open the workout list to choose one.
 */
export function useTrainNow() {
  const data = useData()
  const actions = useActions()
  const navigate = useNavigate()
  const toast = useToast()

  const state = useMemo(() => {
    const running = data.sessions.find((s) => s.status === 'in_progress')
    if (running) return { mode: 'continue' as TrainNowMode, label: 'Continuar treino', sessionId: running.id, workoutId: undefined }
    const today = toDateKey(new Date())
    const doneToday = completedSessions(data.sessions).filter((s) => toDateKey(s.finishedAt!) === today)
    const planned = expandSchedule(data.schedule, today, today).find(
      (o) =>
        o.item.type === 'workout' &&
        o.item.workoutId &&
        data.workouts.some((w) => w.id === o.item.workoutId && !w.archivedAt && w.exercises.length) &&
        !doneToday.some((s) => s.workoutId === o.item.workoutId),
    )
    if (planned) return { mode: 'start' as TrainNowMode, label: 'Treinar agora', sessionId: undefined, workoutId: planned.item.workoutId }
    return { mode: 'choose' as TrainNowMode, label: 'Treinar agora', sessionId: undefined, workoutId: undefined }
  }, [data])

  const go = useCallback(async () => {
    if (state.mode === 'continue') return navigate(`/treinos/sessao/${state.sessionId}`)
    if (state.mode === 'start' && state.workoutId) {
      try {
        const session = await actions.startSession(state.workoutId)
        navigate(`/treinos/sessao/${session.id}`)
      } catch (err) {
        toast.error('Não foi possível iniciar', err instanceof Error ? err.message : undefined)
      }
      return
    }
    navigate(data.workouts.some((w) => !w.archivedAt) ? '/treinos' : '/treinos/novo')
  }, [state, actions, navigate, toast, data.workouts])

  return { ...state, go }
}
