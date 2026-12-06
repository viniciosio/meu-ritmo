import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '@/store/StoreProvider'
import { useToast } from '@/components/ui/Toast'
import { planReminders } from '@/services/reminderPlanner'
import { isNativeApp } from '@/lib/platform'

/**
 * Reminders.
 * - Android/iOS app: plans the next 7 days and schedules them as OS local notifications
 *   (they fire with the app closed). Re-synced whenever the routine, tasks, sessions or preferences change.
 * - Browser: no push server exists, so reminders show while the page is open (toast + browser notification).
 */
export function useReminders() {
  const data = useData()
  const { schedule, tasks, sessions, user } = data
  const toast = useToast()
  const navigate = useNavigate()
  const native = isNativeApp()
  const prefs = user.preferences
  const latest = useRef(data)
  latest.current = data

  // ---- Native: keep OS schedule in sync (debounced) ----
  useEffect(() => {
    if (!native) return
    const t = window.setTimeout(async () => {
      const mod = await import('@/lib/nativeNotifications')
      try {
        if (!latest.current.user.preferences.notificationsEnabled) return void (await mod.clearNativeReminders())
        if ((await mod.checkNotificationPermission()) !== 'granted') return
        await mod.syncNativeReminders(planReminders(latest.current))
      } catch (err) {
        console.warn('Falha ao agendar lembretes', err)
      }
    }, 800)
    return () => window.clearTimeout(t)
  }, [native, schedule, tasks, sessions, prefs.notificationsEnabled, prefs.taskReminders, prefs.missedWorkoutReminder, prefs.missedWorkoutTime])

  // ---- Native: open the right screen when a notification is tapped ----
  useEffect(() => {
    if (!native) return
    let off = () => {}
    void import('@/lib/nativeNotifications').then((m) => {
      off = m.onNotificationTap((href) => navigate(href))
    })
    return () => off()
  }, [native, navigate])

  // ---- Web: fire due reminders while the page is open ----
  const last = useRef(new Date())
  useEffect(() => {
    if (native || !prefs.notificationsEnabled) return
    const sound = prefs.reminderSound
    const tick = () => {
      const now = new Date()
      const due = planReminders(latest.current, last.current).filter((r) => r.at <= now)
      last.current = now
      for (const r of due) {
        toast.show({ tone: 'info', title: r.title, description: r.body, duration: 8000 })
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(r.title, { body: r.body, icon: '/favicon.svg', silent: !sound })
          } catch {
            /* some browsers only allow notifications from a service worker */
          }
        }
        if (sound) beep()
      }
    }
    const id = window.setInterval(tick, 30_000)
    return () => window.clearInterval(id)
  }, [native, prefs.notificationsEnabled, prefs.reminderSound, toast])
}

export function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
    osc.onended = () => void ctx.close()
  } catch {
    /* audio not available */
  }
}
