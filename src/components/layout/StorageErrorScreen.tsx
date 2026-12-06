import { useState } from 'react'
import { DatabaseZap, RotateCcw, Trash2 } from 'lucide-react'
import { useStore } from '@/store/StoreProvider'
import { StorageError } from '@/repositories'
import { Button, useConfirm } from '@/components/ui'
import { LogoMark } from './Logo'

export function StorageErrorScreen({ error }: { error: Error | null }) {
  const store = useStore()
  const [busy, setBusy] = useState(false)
  const confirm = useConfirm()
  const corrupted = error instanceof StorageError && error.code === 'corrupted'
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div role="alert" className="w-full max-w-md rounded-card border border-line bg-card p-6 text-center shadow-card sm:p-8">
        <LogoMark className="mx-auto mb-6" />
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-danger/12 text-danger">
          <DatabaseZap className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold text-fg">Não foi possível carregar seus dados</h1>
        <p className="mt-2 text-sm text-fg-2">{error?.message ?? 'Ocorreu um erro inesperado.'}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button
            leftIcon={<RotateCcw className="size-4" />}
            loading={busy}
            onClick={async () => {
              setBusy(true)
              await store.load()
              setBusy(false)
            }}
          >
            Tentar novamente
          </Button>
          {corrupted && (
            <Button
              variant="danger"
              leftIcon={<Trash2 className="size-4" />}
              onClick={async () => {
                const ok = await confirm({
                  title: 'Descartar dados corrompidos?',
                  description: 'Apenas o conjunto de dados que não pôde ser lido será apagado. Essa ação não pode ser desfeita.',
                  confirmLabel: 'Descartar',
                  tone: 'danger',
                })
                if (ok) await store.discardCorrupted()
              }}
            >
              Descartar dados corrompidos
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
