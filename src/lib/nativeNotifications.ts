/**
 * OS-level local notifications (Android/iOS) via @capacitor/local-notifications.
 * Reminders are scheduled on the device, so they fire with the app closed and without any server.
 */
import { LocalNotifications } from '@capacitor/local-notifications'
import type { PlannedReminder } from '@/services/reminderPlanner'
import { platformName } from './platform'

export const CHANNEL_ID = 'meu-ritmo-lembretes'
export type NotifPermission = 'granted' | 'denied' | 'prompt'

let channelReady = false
async function ensureChannel() {
  if (channelReady || platformName() !== 'android') return
  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Lembretes de treino',
    description: 'Treinos, tarefas e avisos da sua rotina',
    importance: 4, // high: heads-up
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#C5F03C',
  })
  channelReady = true
}

const normalize = (s: string): NotifPermission => (s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : 'prompt')

export async function checkNotificationPermission(): Promise<NotifPermission> {
  return normalize((await LocalNotifications.checkPermissions()).display)
}

export async function requestNotificationPermission(): Promise<NotifPermission> {
  return normalize((await LocalNotifications.requestPermissions()).display)
}

/** Android 12+: whether reminders can fire at the exact minute (otherwise the OS may delay them). */
export async function checkExactAlarms(): Promise<NotifPermission | 'n/a'> {
  if (platformName() !== 'android') return 'n/a'
  try {
    return normalize((await LocalNotifications.checkExactNotificationSetting()).exact_alarm)
  } catch {
    return 'n/a'
  }
}
export async function openExactAlarmSettings() {
  if (platformName() === 'android') await LocalNotifications.changeExactNotificationSetting()
}

async function cancelAllPending() {
  const { notifications } = await LocalNotifications.getPending()
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map((n) => ({ id: n.id })) })
}

/** Makes the OS schedule match the plan exactly (cancel everything pending, schedule the new set). */
export async function syncNativeReminders(plans: PlannedReminder[]): Promise<number> {
  await ensureChannel()
  await cancelAllPending()
  if (!plans.length) return 0
  await LocalNotifications.schedule({
    notifications: plans.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      schedule: { at: p.at, allowWhileIdle: true },
      channelId: CHANNEL_ID,
      iconColor: '#C5F03C',
      extra: { href: p.href, kind: p.kind, key: p.key },
    })),
  })
  return plans.length
}

export async function clearNativeReminders() {
  await cancelAllPending()
}

export async function sendTestNotification() {
  await ensureChannel()
  await LocalNotifications.schedule({
    notifications: [
      {
        id: 999_001,
        title: 'Meu Ritmo',
        body: 'As notificações estão funcionando. Os lembretes da sua rotina chegam aqui',
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        channelId: CHANNEL_ID,
        iconColor: '#C5F03C',
        extra: { href: '/perfil' },
      },
    ],
  })
}

/** Calls `onOpen(href)` when the user taps a notification. Returns an unsubscribe function. */
export function onNotificationTap(onOpen: (href: string) => void): () => void {
  const handle = LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const href = (action.notification.extra as { href?: string } | undefined)?.href
    if (href) onOpen(href)
  })
  return () => void handle.then((h) => h.remove())
}
