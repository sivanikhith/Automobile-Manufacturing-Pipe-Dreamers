import { ChevronRight, Cloud, Database, Gem, LayoutDashboard, Sparkles } from 'lucide-react'
import StatusBadge from '../common/StatusBadge'
import { formatNumber } from '../../utils/format'

const STAGE_STYLE = {
  bronze: { Icon: Cloud, tint: 'from-amber-50 to-white', ring: 'ring-amber-200', icon: 'bg-amber-100 text-amber-700', bar: 'bg-amber-500' },
  silver: { Icon: Sparkles, tint: 'from-slate-100 to-white', ring: 'ring-slate-300', icon: 'bg-slate-200 text-slate-700', bar: 'bg-slate-400' },
  gold: { Icon: Gem, tint: 'from-yellow-50 to-white', ring: 'ring-yellow-300', icon: 'bg-yellow-100 text-yellow-700', bar: 'bg-yellow-500' },
  dashboard: { Icon: LayoutDashboard, tint: 'from-blue-50 to-white', ring: 'ring-blue-200', icon: 'bg-blue-100 text-blue-700', bar: 'bg-blue-600' },
  default: { Icon: Database, tint: 'from-slate-50 to-white', ring: 'ring-slate-200', icon: 'bg-slate-100 text-slate-600', bar: 'bg-slate-400' },
}

/**
 * Bronze → Silver → Gold → Dashboard.
 * stages: [{ id, name, detail, records, status, metrics?: [{label, value, tone}] }]
 */
export default function PipelineFlow({ stages, size = 'compact' }) {
  const large = size === 'large'
  return (
    <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-stretch">
      {stages.map((s, i) => {
        const st = STAGE_STYLE[s.id] || STAGE_STYLE.default
        const { Icon } = st
        return (
          <div key={s.id} className="flex flex-1 flex-col items-stretch gap-2 md:flex-row md:items-center">
            <div className={`relative flex-1 overflow-hidden rounded-lg bg-gradient-to-b ${st.tint} p-3 ring-1 ${st.ring}`}>
              <span className={`absolute inset-x-0 top-0 h-0.5 ${st.bar}`} />
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${st.icon}`}>
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="text-[13px] font-semibold text-slate-900">{s.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{s.detail}</p>
                  </div>
                </div>
              </div>
              <p className={`tabular mt-2.5 font-semibold tracking-tight text-slate-900 ${large ? 'text-2xl' : 'text-lg'}`}>
                {s.records === null || s.records === undefined ? <span className="text-sm font-medium text-slate-500">{s.recordsLabel || 'Live'}</span> : formatNumber(s.records)}
                {s.records !== null && s.records !== undefined && <span className="ml-1 text-[11px] font-medium text-slate-400">{s.unit || 'rows'}</span>}
              </p>
              {!large && (
                <div className="mt-1.5">
                  <StatusBadge status={s.status} size="xs" label={s.status === 'success' ? 'Healthy' : 'Attention'} />
                </div>
              )}
              {large && s.metrics && (
                <dl className="mt-2 space-y-1 border-t border-slate-200/70 pt-2">
                  {s.metrics.map((m) => (
                    <div key={m.label} className="flex items-center justify-between text-xs">
                      <dt className="text-slate-500">{m.label}</dt>
                      <dd className={`tabular font-semibold ${m.tone === 'bad' ? 'text-red-600' : m.tone === 'warn' ? 'text-amber-600' : m.tone === 'good' ? 'text-emerald-600' : 'text-slate-800'}`}>{m.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {large && (
                <div className="mt-2.5">
                  <StatusBadge status={s.status} size="xs" label={s.statusLabel} />
                </div>
              )}
            </div>
            {i < stages.length - 1 && (
              <div className="flex items-center justify-center text-slate-300 md:w-4">
                <ChevronRight size={18} className="rotate-90 md:rotate-0" strokeWidth={2.5} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
