import type { WeightUnit } from '@/types'

export const LB_PER_KG = 2.2046226218

/** Converts a stored kilogram value into the display unit. */
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg * LB_PER_KG
}

/** Converts a value typed in the display unit back to kilograms (storage unit). */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value / LB_PER_KG
}

export function roundWeight(value: number): number {
  return Math.round(value * 10) / 10
}

const numberFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const compactFmt = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

export function formatNumber(n: number): string {
  return numberFmt.format(n)
}
export function formatCompact(n: number): string {
  return Math.abs(n) >= 10_000 ? compactFmt.format(n) : numberFmt.format(Math.round(n))
}

export function formatWeight(kg: number | undefined, unit: WeightUnit): string {
  if (kg === undefined || kg === null || Number.isNaN(kg)) return '—'
  return `${formatNumber(roundWeight(fromKg(kg, unit)))} ${unit}`
}
