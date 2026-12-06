import { useCallback } from 'react'
import { useActions } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { useConfirm, useToast } from '@/components/ui'
import type { Task } from '@/types'

/** Shared toggle/delete behaviour (with undo + series-aware confirmation) for task lists. */
export function useTaskHandlers() {
  const actions = useActions()
  const toast = useToast()
  const confirm = useConfirm()
  const { run } = useAsyncAction()

  const toggle = useCallback(
    async (task: Task) => {
      const updated = await run(() => actions.toggleTask(task.id))
      if (updated?.status === 'completed') {
        toast.show({
          tone: 'success',
          title: 'Tarefa concluída',
          description: task.title,
          action: { label: 'Desfazer', onClick: () => void run(() => actions.toggleTask(task.id)) },
        })
      }
    },
    [actions, run, toast],
  )

  const remove = useCallback(
    async (task: Task) => {
      const recurring = !!task.seriesId && task.recurrence !== 'none'
      const choice = await confirm({
        title: 'Excluir tarefa?',
        description: recurring
          ? `"${task.title}" se repete. Você pode excluir só esta ocorrência ou esta e as próximas.`
          : `"${task.title}" será removida permanentemente.`,
        confirmLabel: recurring ? 'Somente esta' : 'Excluir',
        altLabel: recurring ? 'Esta e as próximas' : undefined,
        tone: 'danger',
      })
      if (!choice) return
      await run(() => actions.deleteTask(task.id, choice === 'alt' ? 'following' : 'single'), { success: 'Tarefa excluída' })
    },
    [actions, confirm, run],
  )

  return { toggle, remove }
}
