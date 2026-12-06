/**
 * Native storage for the Android/iOS app (Capacitor Preferences → SharedPreferences / UserDefaults).
 * Unlike the WebView's localStorage, the OS does not purge it under storage pressure.
 *
 * The repository layer is synchronous, so the adapter keeps an in-memory copy (hydrated at startup)
 * and writes through to Preferences in order. Write failures are reported via `onWriteError`.
 */
import { Preferences } from '@capacitor/preferences'
import type { StorageAdapter } from './storage'

const PREFIX = 'fytro:'

export class PreferencesStorageAdapter implements StorageAdapter {
  readonly kind = 'native' as const
  private chain: Promise<unknown> = Promise.resolve()
  onWriteError?: (err: unknown) => void

  private constructor(private readonly map: Map<string, string>) {}

  static async create(): Promise<PreferencesStorageAdapter> {
    const { keys } = await Preferences.keys()
    const map = new Map<string, string>()
    for (const key of keys.filter((k) => k.startsWith(PREFIX))) {
      const { value } = await Preferences.get({ key })
      if (value !== null) map.set(key, value)
    }
    const adapter = new PreferencesStorageAdapter(map)
    if (map.size === 0) await adapter.migrateFromLocalStorage()
    return adapter
  }

  /** One-time copy of data saved by earlier versions (WebView localStorage). */
  private async migrateFromLocalStorage() {
    try {
      const ls = window.localStorage
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i)
        if (!key?.startsWith(PREFIX)) continue
        const value = ls.getItem(key)
        if (value === null) continue
        this.map.set(key, value)
        await Preferences.set({ key, value })
      }
    } catch {
      /* nothing to migrate */
    }
  }

  private enqueue(op: () => Promise<void>) {
    this.chain = this.chain.then(op).catch((err) => this.onWriteError?.(err))
  }

  /** Resolves when every pending write has reached native storage. */
  flush(): Promise<unknown> {
    return this.chain
  }

  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null
  }
  setItem(key: string, value: string) {
    this.map.set(key, value)
    this.enqueue(() => Preferences.set({ key, value }))
  }
  removeItem(key: string) {
    this.map.delete(key)
    this.enqueue(() => Preferences.remove({ key }))
  }
  keys() {
    return [...this.map.keys()]
  }
}
