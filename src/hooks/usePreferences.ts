import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { useData } from '@/store/StoreProvider'
import { formatWeight, fromKg, roundWeight, toKg } from '@/lib/units'
import type { ThemePreference } from '@/types'

function subscribeMedia(cb: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: light)')
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const prefersLight = () => window.matchMedia('(prefers-color-scheme: light)').matches

/** Applies the theme preference to <html data-fytro-theme>. */
export function useApplyTheme(theme: ThemePreference) {
  const systemLight = useSyncExternalStore(subscribeMedia, prefersLight, () => false)
  useEffect(() => {
    const resolved = theme === 'system' ? (systemLight ? 'light' : 'dark') : theme
    document.documentElement.dataset.fytroTheme = resolved
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'light' ? '#F2F4EC' : '#0E0F0C')
  }, [theme, systemLight])
}

/** Weight unit helpers bound to the user's preference. Storage is always kg. */
export function useWeightUnit() {
  const { user } = useData()
  const unit = user.preferredWeightUnit
  const format = useCallback((kg: number | undefined) => formatWeight(kg, unit), [unit])
  const display = useCallback((kg: number | undefined) => (kg === undefined ? undefined : roundWeight(fromKg(kg, unit))), [unit])
  const parse = useCallback((value: number | undefined) => (value === undefined ? undefined : toKg(value, unit)), [unit])
  return useMemo(() => ({ unit, format, display, parse }), [unit, format, display, parse])
}

export function useWeekStart() {
  return useData().user.preferences.weekStartsOn
}
