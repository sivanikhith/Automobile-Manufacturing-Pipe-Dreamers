import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartTooltip from './ChartTooltip'
import { AXIS, GRID, PRIMARY } from './palette'

/**
 * One-measure bar chart.
 * layout 'horizontal' = vertical columns; 'vertical' = horizontal bars (better for long names).
 * colorFn(row) lets a chart colour by entity; defaults to a single hue.
 */
export default function BarChartBasic({
  data, dataKey, name, nameKey = 'name', layout = 'horizontal', valueFormat = (v) => v, axisFormat,
  color = PRIMARY, colorFn, extra, showLabels = false, labelFormat, categoryWidth = 110, barSize, domain,
}) {
  const horizontalBars = layout === 'vertical'
  const radius = horizontalBars ? [0, 4, 4, 0] : [4, 4, 0, 0]
  const fmtAxis = (v) => (axisFormat || valueFormat)(v)
  const fmtValue = (v) => valueFormat(v)
  const fmtLabel = (v) => (labelFormat || valueFormat)(v)
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={layout} margin={{ top: 6, right: showLabels && horizontalBars ? 64 : 8, bottom: 0, left: 0 }} barCategoryGap="22%">
        <CartesianGrid {...GRID} vertical={horizontalBars} horizontal={!horizontalBars} />
        {horizontalBars ? (
          <>
            <XAxis type="number" tickLine={false} axisLine={false} tick={AXIS.tick} tickFormatter={fmtAxis} domain={domain} />
            <YAxis type="category" dataKey={nameKey} tickLine={false} axisLine={{ stroke: AXIS.stroke }} tick={{ ...AXIS.tick, fill: '#334155' }} width={categoryWidth} />
          </>
        ) : (
          <>
            <XAxis dataKey={nameKey} tickLine={false} axisLine={{ stroke: AXIS.stroke }} tick={{ ...AXIS.tick, fill: '#334155' }} interval={0} dy={4} />
            <YAxis tickLine={false} axisLine={false} tick={AXIS.tick} tickFormatter={fmtAxis} width={76} domain={domain} />
          </>
        )}
        <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={<ChartTooltip defaultFormat={fmtValue} extra={extra} />} />
        <Bar dataKey={dataKey} name={name} fill={color} radius={radius} barSize={barSize} isAnimationActive={false}>
          {colorFn && data.map((row) => <Cell key={row[nameKey]} fill={colorFn(row)} />)}
          {showLabels && (
            <LabelList dataKey={dataKey} position={horizontalBars ? 'right' : 'top'} formatter={fmtLabel} style={{ fontSize: 11, fill: '#475569', fontWeight: 500 }} />
          )}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
