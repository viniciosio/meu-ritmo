import type { ReactNode } from 'react'

/** Tooltip body: text uses text tokens, a small swatch carries the series identity. */
export function ChartTooltipBox({ title, rows }: { title: ReactNode; rows: { label: string; value: ReactNode; color: string }[] }) {
  return (
    <div className="rounded-lg border border-line-strong bg-surface px-3 py-2 shadow-pop">
      <p className="mb-1 text-xs text-fg-muted">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 text-sm text-fg">
          <span className="size-2 rounded-full" style={{ background: r.color }} aria-hidden="true" />
          <span className="text-fg-2">{r.label}</span>
          <span className="tabular ml-auto pl-3 font-semibold">{r.value}</span>
        </p>
      ))}
    </div>
  )
}
