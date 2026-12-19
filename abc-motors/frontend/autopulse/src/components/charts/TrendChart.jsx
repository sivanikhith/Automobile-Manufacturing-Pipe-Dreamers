import { useMemo } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartTooltip from './ChartTooltip'
import { AXIS, GRID } from './palette'

const PARTIAL_SUFFIX = '__partial'

/**
 * Single-axis time series. series: [{ key, name, color, type: 'area'|'line' }]
 * If the last point carries `partial: true` (e.g. month-to-date), the final
 * segment is drawn dashed so an incomplete period never reads as a collapse.
 */
export default function TrendChart({ data, series, xKey = 'label', yFormat = (v) => v, tooltipFormat, yDomain, yTicks, reference, extra, minTickGap = 24 }) {
  const partial = data.length > 1 && data[data.length - 1].partial

  const chartData = useMemo(() => {
    if (!partial) return data
    const n = data.length
    return data.map((d, i) => {
      const o = { ...d }
      for (const s of series) {
        o[s.key + PARTIAL_SUFFIX] = i >= n - 2 ? d[s.key] : null
        if (i === n - 1) o[s.key] = null
      }
      return o
    })
  }, [data, series, partial])

  const fmtAxis = (v) => yFormat(v)
  const fmtTip = (v) => (tooltipFormat || yFormat)(v)

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={chartData} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
        <defs>
          {series.filter((s) => s.type === 'area').map((s) => (
            <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.18} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.01} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} {...GRID} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={{ stroke: AXIS.stroke }} tick={AXIS.tick} minTickGap={minTickGap} dy={4} />
        <YAxis tickLine={false} axisLine={false} tick={AXIS.tick} tickFormatter={fmtAxis} width={76} domain={yDomain} ticks={yTicks} />
        <Tooltip
          cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '3 3' }}
          content={<ChartTooltip defaultFormat={fmtTip} extra={extra} labelFormatter={(l, row) => (row.partial ? `${l} · to date` : l)} />}
        />
        {reference && (
          <ReferenceLine
            y={reference.value}
            stroke={reference.color || '#94a3b8'}
            strokeDasharray="4 4"
            label={{ value: reference.label, position: 'insideTopLeft', fill: '#64748b', fontSize: 11 }}
          />
        )}
        {series.map((s) =>
          s.type === 'area' ? (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#grad-${s.key})`}
              connectNulls
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
              isAnimationActive={false}
            />
          ) : (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              dot={data.length <= 16 ? { r: 3, strokeWidth: 0, fill: s.color } : false}
              connectNulls
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
              isAnimationActive={false}
            />
          ),
        )}
        {partial &&
          series.map((s) => (
            <Line
              key={s.key + PARTIAL_SUFFIX}
              type="monotone"
              dataKey={s.key + PARTIAL_SUFFIX}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeOpacity={0.75}
              dot={{ r: 3, strokeWidth: 1.5, stroke: s.color, fill: '#fff' }}
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
              legendType="none"
              isAnimationActive={false}
            />
          ))}
      </ComposedChart>
    </ResponsiveContainer>
  )
}
