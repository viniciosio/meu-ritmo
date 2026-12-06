import { describe, expect, it } from 'vitest'
import { MemoryStorageAdapter, LocalStorageAdapter, StorageError, STORAGE_KEYS, ensureSchema } from '@/repositories'
import { FytroStore } from '@/store/FytroStore'

describe('storage & store', () => {
  it('loads defaults on an empty store and persists commits', async () => {
    const adapter = new MemoryStorageAdapter()
    const store = new FytroStore(adapter)
    await store.load()
    expect(store.getState().status).toBe('ready')
    await store.commit({ user: { ...store.data.user, name: 'Ana' } })
    const reloaded = new FytroStore(adapter)
    await reloaded.load()
    expect(reloaded.data.user.name).toBe('Ana')
  })

  it('reports corrupted JSON as an error state and can discard it', async () => {
    const adapter = new MemoryStorageAdapter()
    ensureSchema(adapter)
    adapter.setItem(STORAGE_KEYS.tasks, '{broken')
    const store = new FytroStore(adapter)
    await store.load()
    const state = store.getState()
    expect(state.status).toBe('error')
    expect(state.error).toBeInstanceOf(StorageError)
    await store.discardCorrupted()
    expect(store.getState().status).toBe('ready')
  })

  it('drops individually invalid records and counts them', async () => {
    const adapter = new MemoryStorageAdapter()
    adapter.setItem(STORAGE_KEYS.goals, JSON.stringify([{ id: 'x' }]))
    const store = new FytroStore(adapter)
    await store.load()
    expect(store.getState().droppedRecords).toBe(1)
    expect(store.data.goals).toHaveLength(0)
  })

  it('maps quota errors and keeps UI state unchanged when saving fails', async () => {
    const quota = {
      length: 0,
      key: () => null,
      getItem: () => null,
      removeItem: () => {},
      clear: () => {},
      setItem: (k: string) => {
        if (k.includes('tasks')) throw new DOMException('full', 'QuotaExceededError')
      },
    } as unknown as Storage
    const store = new FytroStore(new LocalStorageAdapter(quota))
    await store.load()
    await expect(store.commit({ tasks: [] as never[] }).then(() => store.commit({ tasks: [{ id: 'a' } as never] }))).rejects.toMatchObject({ code: 'quota' })
    expect(store.data.tasks).toHaveLength(0)
  })

  it('refuses data written by a newer schema', () => {
    const adapter = new MemoryStorageAdapter()
    adapter.setItem('fytro:meta', JSON.stringify({ schemaVersion: 99 }))
    expect(() => ensureSchema(adapter)).toThrow(StorageError)
  })
})
