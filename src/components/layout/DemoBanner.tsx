import { FlaskConical } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { hasDemoData } from '@/services/demo'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { useConfirm, Button } from '@/components/ui'

/** Always visible while demonstration records exist, so they are never mistaken for personal data. */
export function DemoBanner() {
  const data = useData()
  const actions = useActions()
  const confirm = useConfirm()
  const { run, pending } = useAsyncAction()
  if (!hasDemoData(data)) return null
  return (
    <div className="border-b border-accent/20 bg-accent/[0.07]">
      <div className="mx-auto flex max-w-[1440px] items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-fg-2">
          <FlaskConical className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-fg">Modo demonstração</strong>
            <span className="hidden sm:inline">: alguns registros são exemplos e não representam sua atividade real.</span>
            <span className="sm:hidden"> · dados de exemplo</span>
          </span>
        </p>
        <Button
          size="sm"
          aria-label="Remover exemplos"
          variant="outline"
          loading={pending}
          onClick={async () => {
            const ok = await confirm({
              title: 'Remover dados de demonstração?',
              description: 'Somente os exemplos serão apagados. Tudo o que você criou será mantido.',
              confirmLabel: 'Remover exemplos',
              tone: 'danger',
            })
            if (ok) await run(() => actions.removeDemoData(), { success: 'Dados de demonstração removidos' })
          }}
        >
          <span className="hidden sm:inline">Remover exemplos</span>
          <span className="sm:hidden">Remover</span>
        </Button>
      </div>
    </div>
  )
}
