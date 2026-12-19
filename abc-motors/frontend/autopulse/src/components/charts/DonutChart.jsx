import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import ChartTooltip from './ChartTooltip'

/**
 * Donut with a centre total and a direct-labelled legend (name, value, share).
 * data: [{ name, [valueKey], color }]
 */
export default function DonutChart({ data, valueKey = 'value', format = (v) => v, centerLabel = 'Total', centerFormat }) {
  const total = data.reduce((a, d) => a + d[valueKey], 0)
  return (
    <div className="flex h-full items-center gap-4">
      <div className="relative h-full min-h-[160px] w-1/2 min-w-[150px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey={valueKey} nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={1.5} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              content={<ChartTooltip defaultFormat={format} extra={(row) => [{ label: 'Share', value: `${((row[valueKey] / total) * 100).toFixed(1)}%` }]} />}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{centerLabel}</span>
          <span className="tabular text-lg font-semibold text-slate-900">{(centerFormat || format)(total)}</span>
        </div>
      </div>
      <ul className="flex-1 space-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: d.color }} />
              <span className="truncate">{d.name}</span>
            </span>
            <span className="tabular flex items-baseline gap-2 whitespace-nowrap">
              <span className="font-semibold text-slate-800">{format(d[valueKey])}</span>
              <span className="w-10 text-right text-slate-400">{total ? ((d[valueKey] / total) * 100).toFixed(1) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
