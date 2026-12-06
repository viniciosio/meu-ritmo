/**
 * Key/value storage adapter. Components never touch this directly:
 * repositories use it, the store uses repositories.
 * Swapping to a remote backend (e.g. Supabase) means implementing new repositories,
 * not changing UI code.
 */
export interface StorageAdapter {
  readonly kind: 'localStorage' | 'memory' | 'native'
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
  keys(): string[]
}

export class StorageError extends Error {
  constructor(
    message: string,
    public readonly code: 'quota' | 'unavailable' | 'corrupted' | 'invalid' | 'unknown',
    public readonly key?: string,
  ) {
    super(message)
    this.name = 'StorageError'
  }
}

function isQuotaError(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22)
  )
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'localStorage' as const
  constructor(private readonly storage: Storage = window.localStorage) {}

  getItem(key: string) {
    try {
      return this.storage.getItem(key)
    } catch {
      throw new StorageError('Não foi possível ler os dados salvos neste navegador.', 'unavailable', key)
    }
  }
  setItem(key: string, value: string) {
    try {
      this.storage.setItem(key, value)
    } catch (err) {
      if (isQuotaError(err)) {
        throw new StorageError(
          'O armazenamento do navegador está cheio. Exporte um backup e remova dados antigos (ex.: foto de perfil).',
          'quota',
          key,
        )
      }
      throw new StorageError('Não foi possível salvar. Verifique se o navegador permite armazenamento local.', 'unavailable', key)
    }
  }
  removeItem(key: string) {
    try {
      this.storage.removeItem(key)
    } catch {
      throw new StorageError('Não foi possível remover os dados.', 'unavailable', key)
    }
  }
  keys() {
    const out: string[] = []
    for (let i = 0; i < this.storage.length; i++) {
      const k = this.storage.key(i)
      if (k) out.push(k)
    }
    return out
  }
}

/** In-memory fallback (private mode with storage blocked, tests). Data is lost on reload. */
export class MemoryStorageAdapter implements StorageAdapter {
  readonly kind = 'memory' as const
  private map = new Map<string, string>()
  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null
  }
  setItem(key: string, value: string) {
    this.map.set(key, value)
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
  keys() {
    return [...this.map.keys()]
  }
}

/** Picks native storage in the Android/iOS app, otherwise localStorage (or memory as a last resort). */
export async function createPlatformAdapter(): Promise<StorageAdapter> {
  const { isNativeApp } = await import('@/lib/platform')
  if (isNativeApp()) {
    const { PreferencesStorageAdapter } = await import('./preferencesAdapter')
    const adapter = await PreferencesStorageAdapter.create()
    adapter.onWriteError = (err) => window.dispatchEvent(new CustomEvent('meuritmo:storage-error', { detail: err }))
    return adapter
  }
  return createDefaultAdapter()
}

/** Picks localStorage when usable, otherwise an in-memory adapter. */
export function createDefaultAdapter(): StorageAdapter {
  try {
    const probe = '__fytro_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return new LocalStorageAdapter()
  } catch {
    return new MemoryStorageAdapter()
  }
}
