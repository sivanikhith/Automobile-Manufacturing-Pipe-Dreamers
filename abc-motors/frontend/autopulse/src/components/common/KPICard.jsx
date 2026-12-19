import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import Skeleton from './Skeleton'

/**
 * @param {string}   label
 * @param {{value:number, change:number|null}} metric
 * @param {(n:number)=>string} format
 * @param {boolean}  lowerIsBetter  flips the good/bad colouring of the delta
 */
export default function KPICard({ label, metric, format, icon: Icon, lowerIsBetter = false, hint, loading, accent = 'blue' }) {
  const change = metric?.change
  const hasChange = change !== null && change !== undefined && Number.isFinite(change)
  const flat = hasChange && Math.abs(change) < 0.05
  const good = hasChange && !flat && (lowerIsBetter ? change < 0 : change > 0)
  const DeltaIcon = !hasChange || flat ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight

  const accents = {
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  }

  return (
    <div className="group relative rounded-lg border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        {Icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ring-1 ${accents[accent]}`}>
            <Icon size={16} strokeWidth={2} />
          </span>
        )}
      </div>

      {loading && !metric ? (
        <div className="mt-2 space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-24" />
        </div>
      ) : (
        <>
          <p className={`tabular mt-1 text-[26px] font-semibold leading-tight tracking-tight text-slate-900 transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {format(metric?.value)}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span
              className={`tabular inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold ${
                !hasChange || flat ? 'bg-slate-100 text-slate-500' : good ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              <DeltaIcon size={13} strokeWidth={2.5} aria-hidden />
              {hasChange ? `${Math.abs(change).toFixed(1)}%` : 'n/a'}
              <span className="sr-only">{good ? 'improvement' : 'decline'}</span>
            </span>
            <span className="text-slate-400">{hint || 'vs previous period'}</span>
          </div>
        </>
      )}
    </div>
  )
}
