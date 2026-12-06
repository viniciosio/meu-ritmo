/**
 * Date helpers that always work in the user's local time zone.
 * Persisted values are ISO 8601; days are identified by local "date keys" (YYYY-MM-DD).
 * Never compare localized strings.
 */
import type { WeekStart } from '@/types'

export const DAY_MS = 86_400_000
const LOCALE = 'pt-BR'

const pad = (n: number) => String(n).padStart(2, '0')

export function toDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now)
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
}

/** Adds calendar days (DST-safe because it uses the Date constructor). */
export function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function addDaysToKey(key: string, days: number): string {
  return toDateKey(addDays(fromDateKey(key), days))
}

export function startOfWeek(date: Date, weekStartsOn: WeekStart = 1): Date {
  const d = startOfDay(date)
  const diff = (d.getDay() - weekStartsOn + 7) % 7
  return addDays(d, -diff)
}

export function endOfWeek(date: Date, weekStartsOn: WeekStart = 1): Date {
  return endOfDay(addDays(startOfWeek(date, weekStartsOn), 6))
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function weekDays(date: Date, weekStartsOn: WeekStart = 1): Date[] {
  const start = startOfWeek(date, weekStartsOn)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function isSameDay(a: Date | string, b: Date | string): boolean {
  return toDateKey(a) === toDateKey(b)
}

/** Whole calendar days between two dates (b - a). */
export function diffInDays(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS)
}

/** Builds an ISO string from a local date key and an optional "HH:mm" time. */
export function combineDateTime(dateKey: string, time?: string): string {
  const d = fromDateKey(dateKey)
  if (time) {
    const [h, m] = time.split(':').map(Number)
    d.setHours(h || 0, m || 0, 0, 0)
  }
  return d.toISOString()
}

/** "HH:mm" in local time. */
export function toTimeValue(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function isValidDate(value: unknown): boolean {
  if (typeof value !== 'string' && !(value instanceof Date)) return false
  return !Number.isNaN(new Date(value).getTime())
}

// ---------- Formatting (pt-BR) ----------

const fmtCache = new Map<string, Intl.DateTimeFormat>()
function fmt(opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(opts)
  let f = fmtCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALE, opts)
    fmtCache.set(key, f)
  }
  return f
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const formatLongDate = (d: Date | string) =>
  capitalize(fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d)))
export const formatShortDate = (d: Date | string) =>
  fmt({ day: '2-digit', month: 'short' }).format(new Date(d)).replace('.', '')
export const formatDate = (d: Date | string) =>
  fmt({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d))
export const formatTime = (d: Date | string) => fmt({ hour: '2-digit', minute: '2-digit' }).format(new Date(d))
export const formatWeekdayShort = (d: Date | string) =>
  capitalize(fmt({ weekday: 'short' }).format(new Date(d)).replace('.', ''))
export const formatWeekdayLong = (d: Date | string) => capitalize(fmt({ weekday: 'long' }).format(new Date(d)))
export const formatMonthYear = (d: Date | string) =>
  capitalize(fmt({ month: 'long', year: 'numeric' }).format(new Date(d)))
export const formatMonthShort = (d: Date | string) =>
  capitalize(fmt({ month: 'short' }).format(new Date(d)).replace('.', ''))

export function formatRelativeDay(d: Date | string, now: Date = new Date()): string {
  const diff = diffInDays(now, new Date(d))
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Amanhã'
  if (diff === -1) return 'Ontem'
  if (diff > 1 && diff < 7) return formatWeekdayLong(d)
  return formatShortDate(d)
}

/** 3725 → "1h 02min"; 300 → "5min"; 45 → "45s". */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h}h ${pad(m)}min`
  if (m > 0) return `${m}min`
  return `${s}s`
}

/** 95 → "01:35" (or "1:01:35" over an hour). */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours()
  if (h < 5) return 'Boa noite'
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}
