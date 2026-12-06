import type { z } from 'zod'

export type FieldErrors<T> = Partial<Record<keyof T | string, string>>

/** Validates with a zod schema and returns either data or a flat field → message map. */
export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown,
): { ok: true; data: z.infer<S> } | { ok: false; errors: FieldErrors<z.infer<S>> } {
  const result = schema.safeParse(values)
  if (result.success) return { ok: true, data: result.data }
  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_form'
    if (!errors[key]) errors[key] = issue.message
  }
  return { ok: false, errors: errors as FieldErrors<z.infer<S>> }
}

/** Parses a numeric input that may use a comma as decimal separator. Empty → undefined. */
export function parseNumberInput(value: string): number | undefined {
  const v = value.trim().replace(',', '.')
  if (v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : NaN
}
