import type { z } from 'zod'
import { StorageError, type StorageAdapter } from './storage'

/** Async repository contract — implementable by localStorage today, a remote API tomorrow. */
export interface Repository<T extends { id: string }> {
  list(): Promise<T[]>
  replaceAll(items: T[]): Promise<void>
  clear(): Promise<void>
}

export interface LoadReport {
  key: string
  dropped: number
}

/**
 * Stores a whole collection as one JSON array under a namespaced key.
 * Invalid JSON raises a `corrupted` StorageError; individually invalid records are dropped and reported.
 */
export class LocalCollectionRepository<T extends { id: string }> implements Repository<T> {
  public lastReport: LoadReport | null = null

  constructor(
    private readonly adapter: StorageAdapter,
    readonly key: string,
    private readonly schema: z.ZodType<T>,
  ) {}

  async list(): Promise<T[]> {
    const raw = this.adapter.getItem(this.key)
    if (raw === null) return []
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new StorageError('Os dados salvos estão corrompidos e não puderam ser lidos.', 'corrupted', this.key)
    }
    if (!Array.isArray(parsed)) {
      throw new StorageError('Os dados salvos estão em um formato inesperado.', 'corrupted', this.key)
    }
    const valid: T[] = []
    let dropped = 0
    for (const entry of parsed) {
      const result = this.schema.safeParse(entry)
      if (result.success) valid.push(result.data)
      else dropped++
    }
    this.lastReport = { key: this.key, dropped }
    return valid
  }

  async replaceAll(items: T[]): Promise<void> {
    this.adapter.setItem(this.key, JSON.stringify(items))
  }

  async clear(): Promise<void> {
    this.adapter.removeItem(this.key)
  }
}

/** Single-document repository (user profile & preferences). */
export class LocalDocumentRepository<T> {
  constructor(
    private readonly adapter: StorageAdapter,
    readonly key: string,
    private readonly schema: z.ZodType<T>,
  ) {}

  async get(): Promise<T | null> {
    const raw = this.adapter.getItem(this.key)
    if (raw === null) return null
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new StorageError('O perfil salvo está corrompido.', 'corrupted', this.key)
    }
    const result = this.schema.safeParse(parsed)
    if (!result.success) throw new StorageError('O perfil salvo está em um formato inválido.', 'corrupted', this.key)
    return result.data
  }

  async set(value: T): Promise<void> {
    this.adapter.setItem(this.key, JSON.stringify(value))
  }

  async clear(): Promise<void> {
    this.adapter.removeItem(this.key)
  }
}
