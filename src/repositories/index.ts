import type { Exercise, Goal, ScheduleItem, Task, User, UserProgram, Workout, WorkoutSession } from '@/types'
import { LocalCollectionRepository, LocalDocumentRepository } from './collectionRepository'
import {
  exerciseSchema,
  goalSchema,
  scheduleItemSchema,
  sessionSchema,
  taskSchema,
  userSchema,
  workoutSchema,
  userProgramSchema,
} from './schemas'
import { StorageError, type StorageAdapter } from './storage'

export { StorageError, createDefaultAdapter, createPlatformAdapter, LocalStorageAdapter, MemoryStorageAdapter } from './storage'
export type { StorageAdapter } from './storage'

/** Bump when the persisted shape changes and add a migration below. */
export const SCHEMA_VERSION = 1
export const NAMESPACE = 'fytro'
const META_KEY = `${NAMESPACE}:meta`
const k = (name: string) => `${NAMESPACE}:v${SCHEMA_VERSION}:${name}`

export const STORAGE_KEYS = {
  user: k('user'),
  exercises: k('exercises'),
  workouts: k('workouts'),
  tasks: k('tasks'),
  schedule: k('schedule'),
  sessions: k('sessions'),
  goals: k('goals'),
  programs: k('programs'),
} as const

export function createRepositories(adapter: StorageAdapter) {
  return {
    adapter,
    user: new LocalDocumentRepository<User>(adapter, STORAGE_KEYS.user, userSchema),
    exercises: new LocalCollectionRepository<Exercise>(adapter, STORAGE_KEYS.exercises, exerciseSchema),
    workouts: new LocalCollectionRepository<Workout>(adapter, STORAGE_KEYS.workouts, workoutSchema),
    tasks: new LocalCollectionRepository<Task>(adapter, STORAGE_KEYS.tasks, taskSchema),
    schedule: new LocalCollectionRepository<ScheduleItem>(adapter, STORAGE_KEYS.schedule, scheduleItemSchema),
    sessions: new LocalCollectionRepository<WorkoutSession>(adapter, STORAGE_KEYS.sessions, sessionSchema),
    goals: new LocalCollectionRepository<Goal>(adapter, STORAGE_KEYS.goals, goalSchema),
    programs: new LocalCollectionRepository<UserProgram>(adapter, STORAGE_KEYS.programs, userProgramSchema),
  }
}
export type Repositories = ReturnType<typeof createRepositories>

interface Meta {
  schemaVersion: number
  updatedAt: string
}

type Migration = (adapter: StorageAdapter) => void
/** Migrations keyed by the version they upgrade *to*. */
const MIGRATIONS: Record<number, Migration> = {}

/**
 * Ensures storage is at the current schema version, running migrations in order.
 * Refuses to run against data written by a newer app version.
 */
export function ensureSchema(adapter: StorageAdapter): void {
  const raw = adapter.getItem(META_KEY)
  let meta: Meta | null = null
  if (raw) {
    try {
      meta = JSON.parse(raw) as Meta
    } catch {
      meta = null
    }
  }
  const from = meta?.schemaVersion ?? SCHEMA_VERSION
  if (from > SCHEMA_VERSION) {
    throw new StorageError(
      'Os dados foram salvos por uma versão mais nova do Meu Ritmo. Atualize a página ou o aplicativo.',
      'invalid',
      META_KEY,
    )
  }
  for (let v = from + 1; v <= SCHEMA_VERSION; v++) MIGRATIONS[v]?.(adapter)
  if (!meta || from !== SCHEMA_VERSION) {
    adapter.setItem(META_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString() }))
  }
}

/** Removes every FYTRO key (used by "Apagar todos os dados"). */
export function wipeAll(adapter: StorageAdapter): void {
  for (const key of adapter.keys()) if (key.startsWith(`${NAMESPACE}:`)) adapter.removeItem(key)
}
