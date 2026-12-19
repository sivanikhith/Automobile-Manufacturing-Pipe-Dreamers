import { LoaderCircle } from 'lucide-react'
import Skeleton from './Skeleton'
import EmptyState from './EmptyState'

/**
 * Card shell for every chart: title row, optional action, loading
 * skeleton, empty state, and a fixed-height body for ResponsiveContainer.
 */
export default function ChartCard({ title, subtitle, action, children, loading, empty, height = 280, className = '', bodyClassName = '', footer }) {
  const initialLoad = loading && empty === undefined
  return (
    <section className={`flex flex-col rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {title}
            {loading && !initialLoad && <LoaderCircle size={13} className="animate-spin text-slate-400" aria-label="Refreshing" />}
          </h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className={`relative px-4 pb-4 pt-3 ${bodyClassName}`} style={height ? { height } : undefined}>
        {initialLoad ? (
          <div className="flex h-full flex-col justify-end gap-2">
            <Skeleton className="h-full w-full" />
          </div>
        ) : empty ? (
          <EmptyState />
        ) : (
          <div className={`h-full transition-opacity ${loading ? 'opacity-60' : ''}`}>{children}</div>
        )}
      </div>
      {footer && <footer className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">{footer}</footer>}
    </section>
  )
}
