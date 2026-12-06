import type { ReactNode } from 'react'
import { StoreProvider } from '@/store/StoreProvider'
import { ToastProvider, ConfirmProvider } from '@/components/ui'
import type { StorageAdapter } from '@/repositories'

export function AppProviders({ children, adapter }: { children: ReactNode; adapter?: StorageAdapter }) {
  return (
    <StoreProvider adapter={adapter}>
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </StoreProvider>
  )
}
