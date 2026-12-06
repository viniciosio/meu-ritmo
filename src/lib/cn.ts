/** Joins truthy class-name strings (falsy values such as `false`, `0`, `undefined` are skipped). */
export function cn(...values: unknown[]): string {
  return values.filter((v): v is string => typeof v === 'string' && v.length > 0).join(' ')
}
