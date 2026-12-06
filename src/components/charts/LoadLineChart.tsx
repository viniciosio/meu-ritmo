import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useThemeColors } from '@/hooks/useThemeColors'
import { ChartTooltipBox } from './ChartTooltip'

export interface LinePoint {
  label: string
  value: number
  title?: string
}

interface Props {
  data: LinePoint[]
  valueLabel: string
  unit: string
  height?: number
  ariaLabel: string
}

/** Single-series line (2px) with a 10% wash, ≥8px markers ringed in the surface color, crosshair tooltip. */
export function LoadLineChart({ data, valueLabel, unit, height = 240, ariaLabel }: Props) {
  const c = useThemeColors()
  const values = data.map((d) => d.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max(2, (max - min) * 0.15)
  const domain: [number, number] = [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)]
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="load-wash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.primary} stopOpacity={0.18} />
              <stop offset="1" stopColor={c.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={c.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: c.muted, fontSize: 12 }} minTickGap={24} dy={6} />
          <YAxis domain={domain} tickLine={false} axisLine={false} tick={{ fill: c.muted, fontSize: 12 }} width={48} unit={` ${unit}`} />
          <Tooltip
            cursor={{ stroke: c.text2, strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as LinePoint
              return <ChartTooltipBox title={d.title ?? d.label} rows={[{ label: valueLabel, value: `${d.value} ${unit}`, color: c.primary }]} />
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={c.primary}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="url(#load-wash)"
            isAnimationActive={false}
            dot={{ r: 4, fill: c.primary, stroke: c.card, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: c.primary, stroke: c.card, strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
