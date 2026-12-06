import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'

export interface ConfirmOptions {
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  /** Optional third choice (e.g. "Esta e as próximas"). Resolves to 'alt'. */
  altLabel?: string
}
export type ConfirmResult = boolean | 'alt'

const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<ConfirmResult>) | null>(null)

/** Promise-based confirmation for destructive actions: `if (await confirm({...})) …` */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<(v: ConfirmResult) => void>(() => {})
  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o)
    return new Promise<ConfirmResult>((resolve) => {
      resolver.current = resolve
    })
  }, [])
  const close = (v: ConfirmResult) => {
    resolver.current(v)
    setOpts(null)
  }
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!opts}
        onClose={() => close(false)}
        title={opts?.title ?? ''}
        description={opts?.description}
        size="sm"
        role="alertdialog"
        footer={
          <>
            <Button variant="ghost" onClick={() => close(false)} data-autofocus>
              {opts?.cancelLabel ?? 'Cancelar'}
            </Button>
            {opts?.altLabel && (
              <Button variant={opts.tone === 'danger' ? 'danger' : 'secondary'} onClick={() => close('alt')}>
                {opts.altLabel}
              </Button>
            )}
            <Button variant={opts?.tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)}>
              {opts?.confirmLabel ?? 'Confirmar'}
            </Button>
          </>
        }
      />
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm deve ser usado dentro de <ConfirmProvider>.')
  return ctx
}
