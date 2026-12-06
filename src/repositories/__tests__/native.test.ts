import { beforeEach, describe, expect, it, vi } from 'vitest'

// ---- Capacitor plugin mocks ----
const prefs = new Map<string, string>()
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    keys: vi.fn(async () => ({ keys: [...prefs.keys()] })),
    get: vi.fn(async ({ key }: { key: string }) => ({ value: prefs.has(key) ? prefs.get(key)! : null })),
    set: vi.fn(async ({ key, value }: { key: string; value: string }) => void prefs.set(key, value)),
    remove: vi.fn(async ({ key }: { key: string }) => void prefs.delete(key)),
  },
}))
const pending: { id: number }[] = []
const scheduled: unknown[] = []
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    createChannel: vi.fn(async () => {}),
    getPending: vi.fn(async () => ({ notifications: [...pending] })),
    cancel: vi.fn(async ({ notifications }: { notifications: { id: number }[] }) => {
      for (const n of notifications) pending.splice(pending.findIndex((p) => p.id === n.id), 1)
    }),
    schedule: vi.fn(async ({ notifications }: { notifications: { id: number }[] }) => {
      scheduled.push(...notifications)
      pending.push(...notifications.map((n) => ({ id: n.id })))
      return { notifications }
    }),
  },
}))
vi.mock('@/lib/platform', () => ({ isNativeApp: () => true, platformName: () => 'android' }))

import { PreferencesStorageAdapter } from '../preferencesAdapter'
import { syncNativeReminders, CHANNEL_ID } from '@/lib/nativeNotifications'
import { reminderId } from '@/services/reminderPlanner'

beforeEach(() => {
  prefs.clear()
  pending.length = 0
  scheduled.length = 0
  window.localStorage.clear()
})

describe('native storage adapter', () => {
  it('migrates existing localStorage data on first run and writes through in order', async () => {
    window.localStorage.setItem('fytro:v1:tasks', '[1]')
    window.localStorage.setItem('other', 'x')
    const a = await PreferencesStorageAdapter.create()
    expect(a.getItem('fytro:v1:tasks')).toBe('[1]')
    expect(prefs.get('fytro:v1:tasks')).toBe('[1]')
    expect(prefs.has('other')).toBe(false)
    a.setItem('fytro:v1:tasks', '[2]')
    a.setItem('fytro:v1:tasks', '[3]')
    a.removeItem('fytro:v1:goals')
    expect(a.getItem('fytro:v1:tasks')).toBe('[3]') // sync read from memory
    await a.flush()
    expect(prefs.get('fytro:v1:tasks')).toBe('[3]')
  })

  it('hydrates from native storage on later runs', async () => {
    prefs.set('fytro:v1:user', '{"a":1}')
    const a = await PreferencesStorageAdapter.create()
    expect(a.keys()).toEqual(['fytro:v1:user'])
  })
})

describe('native reminders', () => {
  it('replaces pending notifications with the new plan on the reminders channel', async () => {
    pending.push({ id: 123 })
    const at = new Date(Date.now() + 3600_000)
    const n = await syncNativeReminders([
      { key: 'task:x', id: reminderId('task:x'), kind: 'task', at, title: 'Alongar', body: 'b', href: '/tarefas' },
    ])
    expect(n).toBe(1)
    expect(pending.map((p) => p.id)).toEqual([reminderId('task:x')])
    expect(scheduled[0]).toMatchObject({ title: 'Alongar', channelId: CHANNEL_ID, schedule: { at, allowWhileIdle: true }, extra: { href: '/tarefas' } })
  })
})
