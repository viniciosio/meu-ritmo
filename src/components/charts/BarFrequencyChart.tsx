import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useThemeColors } from '@/hooks/useThemeColors'
import { ChartTooltipBox } from './ChartTooltip'

export interface BarDatum {
  label: string
  value: number
  /** Optional longer label for the tooltip. */
  title?: string
  highlight?: boolean
}

interface Props {
  data: BarDatum[]
  valueLabel: string
  height?: number
  formatValue?: (v: number) => string
  /** Horizontal reference value drawn as a dashed target line. */
  ariaLabel: string
}

/** Single-series column chart: ≤24px bars, 4px rounded tops, hairline grid, hover tooltip. Gray bars; the highlighted one in lime. */
export function BarFrequencyChart({ data, valueLabel, height = 220, formatValue = (v) => String(v), ariaLabel }: Props) {
  const c = useThemeColors()
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke={c.grid} strokeWidth={1} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: c.muted, fontSize: 12 }} interval="preserveStartEnd" dy={6} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: c.muted, fontSize: 12 }} width={44} />
          <Tooltip
            cursor={{ fill: c.grid }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as BarDatum
              return <ChartTooltipBox title={d.title ?? d.label} rows={[{ label: valueLabel, value: formatValue(d.value), color: d.highlight ? c.primary : c.muted }]} />
            }}
          />
          <Bar
            dataKey="value"
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            fill={c.primary}
            isAnimationActive={false}
            shape={(props: unknown) => {
              const p = props as { x: number; y: number; width: number; height: number; payload: BarDatum }
              if (!p.height) return <g />
              const r = Math.min(4, p.height)
              const { x, y, width: w, height: h } = p
              const fill = p.payload.highlight ? c.primary : c.muted
              return <path d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`} fill={fill} />
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
