/**
 * Reactive app store. Loads every repository, exposes an immutable snapshot and persists
 * changes through repositories before publishing them (if saving fails, the UI state is unchanged).
 */
import {
  createRepositories,
  ensureSchema,
  wipeAll,
  StorageError,
  type Repositories,
  type StorageAdapter,
} from '@/repositories'
import { createId } from '@/lib/id'
import { ensureTaskOccurrences } from '@/services/tasks'
import type { FytroData, User } from '@/types'

export type StoreStatus = 'loading' | 'ready' | 'error'

export interface StoreState {
  status: StoreStatus
  data: FytroData | null
  error: Error | null
  storageKind: StorageAdapter['kind']
  /** Number of invalid records ignored while loading. */
  droppedRecords: number
}

type CollectionKey = Exclude<keyof FytroData, 'user'>
const COLLECTIONS: CollectionKey[] = ['exercises', 'workouts', 'tasks', 'schedule', 'sessions', 'goals', 'programs']

export function createDefaultUser(now = new Date()): User {
  return {
    id: createId('user'),
    name: '',
    preferredWeightUnit: 'kg',
    preferences: {
      theme: 'dark',
      weekStartsOn: 1,
      defaultRestSeconds: 90,
      notificationsEnabled: false,
      reminderSound: true,
      defaultReminderMinutes: 30,
      taskReminders: true,
      missedWorkoutReminder: true,
      missedWorkoutTime: '20:00',
    },
    createdAt: now.toISOString(),
  }
}

export class FytroStore {
  private listeners = new Set<() => void>()
  private repos: Repositories
  private state: StoreState

  constructor(private adapter: StorageAdapter) {
    this.repos = createRepositories(adapter)
    this.state = { status: 'loading', data: null, error: null, storageKind: adapter.kind, droppedRecords: 0 }
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = () => this.state

  private setState(patch: Partial<StoreState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((l) => l())
  }

  /** Switches storage backend (used once at startup when the native adapter is ready). */
  useAdapter(adapter: StorageAdapter) {
    this.adapter = adapter
    this.repos = createRepositories(adapter)
    this.setState({ storageKind: adapter.kind })
  }

  get data(): FytroData {
    if (!this.state.data) throw new Error('Os dados ainda não foram carregados.')
    return this.state.data
  }

  async load(now = new Date()): Promise<void> {
    this.setState({ status: 'loading', error: null })
    try {
      ensureSchema(this.adapter)
      const [user, ...lists] = await Promise.all([
        this.repos.user.get(),
        ...COLLECTIONS.map((k) => this.repos[k].list()),
      ])
      const data = { user: user ?? createDefaultUser(now) } as FytroData
      COLLECTIONS.forEach((k, i) => {
        ;(data as unknown as Record<string, unknown>)[k] = lists[i]
      })
      const dropped = COLLECTIONS.reduce((n, k) => n + (this.repos[k].lastReport?.dropped ?? 0), 0)
      if (!user) await this.repos.user.set(data.user)
      const tasks = ensureTaskOccurrences(data.tasks, now)
      if (tasks !== data.tasks) {
        data.tasks = tasks
        await this.repos.tasks.replaceAll(tasks)
      }
      this.setState({ status: 'ready', data, droppedRecords: dropped })
    } catch (err) {
      this.setState({ status: 'error', error: err instanceof Error ? err : new Error(String(err)) })
    }
  }

  /**
   * Persists the changed parts of the dataset, then publishes them.
   * On failure, already-written keys are restored and the error is rethrown for the UI.
   */
  async commit(patch: Partial<FytroData>): Promise<void> {
    const prev = this.data
    const written: (keyof FytroData)[] = []
    try {
      for (const key of Object.keys(patch) as (keyof FytroData)[]) {
        if (patch[key] === undefined || patch[key] === prev[key]) continue
        if (key === 'user') await this.repos.user.set(patch.user!)
        else await this.repos[key].replaceAll(patch[key] as never)
        written.push(key)
      }
    } catch (err) {
      for (const key of written) {
        try {
          if (key === 'user') await this.repos.user.set(prev.user)
          else await this.repos[key].replaceAll(prev[key] as never)
        } catch {
          /* best effort rollback */
        }
      }
      throw err instanceof Error ? err : new StorageError('Falha ao salvar.', 'unknown')
    }
    this.setState({ data: { ...prev, ...patch } })
  }

  private queue: Promise<unknown> = Promise.resolve()

  /**
   * Serialized read-modify-write: `fn` receives the latest data after previous updates finished.
   * Use for rapid successive edits (e.g. logging sets during a session).
   */
  update(fn: (data: FytroData) => Partial<FytroData>): Promise<void> {
    const next = this.queue.then(() => this.commit(fn(this.data)))
    this.queue = next.catch(() => undefined)
    return next
  }

  /** Replaces the whole dataset (import / demo setup). */
  async replaceAll(data: FytroData): Promise<void> {
    await this.commit(data)
  }

  /** Discards the stored value that failed to load and reloads. */
  async discardCorrupted(): Promise<void> {
    const err = this.state.error
    if (err instanceof StorageError && err.key) this.adapter.removeItem(err.key)
    await this.load()
  }

  async wipe(): Promise<void> {
    wipeAll(this.adapter)
    await this.load()
  }
}
