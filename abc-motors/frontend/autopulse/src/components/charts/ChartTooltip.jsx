/**
 * Shared Recharts tooltip.
 * formatters: { [dataKey]: (value) => string }
 * extra: (payloadRow) => [{label, value}] for non-plotted context rows
 */
export default function ChartTooltip({ active, payload, label, formatters = {}, defaultFormat = (v) => v, extra, labelFormatter }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload || {}
  const seen = new Set()
  const rows = payload.filter((p) => {
    if (p.value === null || p.value === undefined || seen.has(p.name)) return false
    seen.add(p.name)
    return true
  })
  const title = labelFormatter ? labelFormatter(label, row) : label ?? row.name
  return (
    <div className="min-w-[160px] rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      {title && <p className="mb-1.5 font-semibold text-slate-800">{title}</p>}
      <div className="space-y-1">
        {rows.map((p) => (
          <div key={p.dataKey ?? p.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
              {p.name}
            </span>
            <span className="tabular font-semibold text-slate-900">{(formatters[p.dataKey] || defaultFormat)(p.value)}</span>
          </div>
        ))}
        {extra?.(row).map((e) => (
          <div key={e.label} className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1">
            <span className="pl-3.5 text-slate-500">{e.label}</span>
            <span className="tabular font-medium text-slate-700">{e.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
