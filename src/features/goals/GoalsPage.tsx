import { useMemo, useState } from 'react'
import { Plus, Target, Trophy } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useNow } from '@/hooks/useNow'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, Card, EmptyState, Tabs, useConfirm } from '@/components/ui'
import { GoalCard } from '@/components/goals/GoalCard'
import { GoalFormModal } from '@/components/goals/GoalFormModal'
import { goalProgress } from '@/services/metrics'
import type { Goal, GoalStatus } from '@/types'

type Tab = 'ativas' | 'concluidas'

export default function GoalsPage() {
  const data = useData()
  const actions = useActions()
  const now = useNow()
  const confirm = useConfirm()
  const { run, pending } = useAsyncAction()
  const [tab, setTab] = useState<Tab>('ativas')
  const [modal, setModal] = useState<{ open: boolean; goal?: Goal | null }>({ open: false })
  const weekStartsOn = data.user.preferences.weekStartsOn

  const list = useMemo(() => {
    const items = data.goals
      .filter((g) => (tab === 'ativas' ? g.status !== 'completed' : g.status === 'completed'))
      .map((g) => ({ goal: g, progress: goalProgress(g, data.sessions, weekStartsOn, now) }))
    return tab === 'ativas'
      ? items.sort((a, b) => (a.goal.status === b.goal.status ? b.progress.ratio - a.progress.ratio : a.goal.status === 'active' ? -1 : 1))
      : items.sort((a, b) => (b.goal.completedAt ?? '').localeCompare(a.goal.completedAt ?? ''))
  }, [data.goals, data.sessions, tab, weekStartsOn, now])

  const counts = { ativas: data.goals.filter((g) => g.status !== 'completed').length, concluidas: data.goals.filter((g) => g.status === 'completed').length }

  const setStatus = (g: Goal, status: GoalStatus) =>
    run(() => actions.setGoalStatus(g.id, status), {
      success: status === 'completed' ? 'Meta concluída' : status === 'paused' ? 'Meta pausada' : 'Meta reativada',
      successDescription: status === 'completed' ? 'Ela fica registrada na aba Concluídas.' : undefined,
    })

  const remove = async (g: Goal) => {
    const ok = await confirm({ title: 'Excluir meta?', description: `"${g.title}" será removida permanentemente, inclusive do histórico.`, confirmLabel: 'Excluir', tone: 'danger' })
    if (ok) await run(() => actions.deleteGoal(g.id), { success: 'Meta excluída' })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Metas"
        description="Objetivos mensuráveis. Frequência e total de treinos são calculados automaticamente pelas sessões finalizadas."
        actions={
          <Button leftIcon={<Plus className="size-4" />} onClick={() => setModal({ open: true, goal: null })}>
            Nova meta
          </Button>
        }
      />
      <Tabs
        label="Metas"
        idPrefix="goals"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'ativas', label: 'Em andamento', count: counts.ativas },
          { value: 'concluidas', label: 'Concluídas', count: counts.concluidas },
        ]}
      />
      <div id="goals-panel" role="tabpanel" aria-labelledby={`goals-tab-${tab}`}>
        {list.length === 0 ? (
          <Card>
            {tab === 'ativas' ? (
              <EmptyState
                icon={<Target />}
                title="Nenhuma meta em andamento"
                description="Comece com uma frequência semanal, por exemplo: treinar 3 vezes por semana."
                action={<Button onClick={() => setModal({ open: true, goal: null })} leftIcon={<Plus className="size-4" />}>Criar primeira meta</Button>}
              />
            ) : (
              <EmptyState icon={<Trophy />} title="Nenhuma meta concluída ainda" description="Quando você concluir uma meta, ela fica registrada aqui." />
            )}
          </Card>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map(({ goal, progress }) => (
              <li key={goal.id} className="flex [&>*]:w-full">
                <GoalCard
                  goal={goal}
                  progress={progress}
                  busy={pending}
                  onEdit={(g) => setModal({ open: true, goal: g })}
                  onDelete={(g) => void remove(g)}
                  onStatus={(g, s) => void setStatus(g, s)}
                  onAdjust={(g, v) => void run(() => actions.setGoalCurrent(g.id, v))}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <GoalFormModal open={modal.open} goal={modal.goal} onClose={() => setModal({ open: false })} />
    </div>
  )
}
