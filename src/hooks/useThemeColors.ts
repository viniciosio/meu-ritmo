import { useEffect, useState } from 'react'

const read = () => {
  const cs = getComputedStyle(document.documentElement)
  const v = (name: string) => cs.getPropertyValue(name).trim()
  return {
    primary: v('--fytro-primary') || '#C5F03C',
    cyan: v('--fytro-cyan') || '#ECFFAE',
    accent: v('--fytro-accent') || '#FF974A',
    success: v('--fytro-success') || '#25C98A',
    card: v('--fytro-card') || '#15243A',
    grid: v('--fytro-border') || 'rgba(255,255,255,.07)',
    text: v('--fytro-text-primary') || '#F5F8FF',
    text2: v('--fytro-text-secondary') || '#9AAAC0',
    muted: v('--fytro-text-muted') || '#66778F',
  }
}
export type ThemeColors = ReturnType<typeof read>

/** Resolved token colors for SVG chart libraries; updates when the theme changes. */
export function useThemeColors(): ThemeColors {
  const [colors, setColors] = useState(read)
  useEffect(() => {
    const obs = new MutationObserver(() => setColors(read()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-fytro-theme'] })
    return () => obs.disconnect()
  }, [])
  return colors
}
