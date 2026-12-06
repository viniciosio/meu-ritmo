import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { MemoryStorageAdapter, createPlatformAdapter, type StorageAdapter } from '@/repositories'
import { FytroStore, type StoreState } from './FytroStore'
import { createActions, type Actions } from './actions'
import type { FytroData } from '@/types'

interface Ctx {
  store: FytroStore
  actions: Actions
}
const StoreContext = createContext<Ctx | null>(null)

export function StoreProvider({ children, adapter }: { children: ReactNode; adapter?: StorageAdapter }) {
  const [ctx] = useState<Ctx>(() => {
    // Until the platform adapter is ready the store stays in "loading" with a throwaway memory adapter.
    const store = new FytroStore(adapter ?? new MemoryStorageAdapter())
    return { store, actions: createActions(store) }
  })
  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!adapter) {
        try {
          const platform = await createPlatformAdapter()
          if (cancelled) return
          ctx.store.useAdapter(platform)
        } catch {
          /* keep memory adapter; the shell shows the "storage blocked" warning */
        }
      }
      if (!cancelled) await ctx.store.load()
    })()
    return () => {
      cancelled = true
    }
  }, [ctx, adapter])
  return <StoreContext.Provider value={ctx}>{children}</StoreContext.Provider>
}

function useCtx(): Ctx {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore deve ser usado dentro de <StoreProvider>.')
  return ctx
}

export function useStoreState(): StoreState {
  const { store } = useCtx()
  return useSyncExternalStore(store.subscribe, store.getState, store.getState)
}

export function useStore() {
  return useCtx().store
}

/** Loaded dataset. Only use beneath the "ready" gate (AppShell). */
export function useData(): FytroData {
  const state = useStoreState()
  if (!state.data) throw new Error('Dados indisponíveis.')
  return state.data
}

export function useActions(): Actions {
  return useCtx().actions
}

/** Memoized selector on top of useData. */
export function useSelector<T>(select: (data: FytroData) => T, deps: unknown[] = []): T {
  const data = useData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => select(data), [data, ...deps])
}
