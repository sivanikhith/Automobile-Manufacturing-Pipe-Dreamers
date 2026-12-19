import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'

export function Select({ label, value, onChange, options, icon: Icon, className = '' }) {
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">{label}</span>
      {Icon && <Icon size={14} className="pointer-events-none absolute left-2.5 text-slate-400" aria-hidden />}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-8 w-full cursor-pointer appearance-none rounded-md border border-slate-200 bg-white pr-8 text-[13px] font-medium text-slate-700 shadow-[0_1px_1px_rgba(15,23,42,0.03)] outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${Icon ? 'pl-8' : 'pl-3'}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-slate-400" aria-hidden />
    </label>
  )
}

/**
 * filters: [{ id, label, value, onChange, options:[{value,label}], icon }]
 * The global date range lives in the header; page-level filters live here.
 */
export default function FilterBar({ filters, onReset, rangeLabel, children }) {
  const active = filters.filter((f) => f.value !== 'all').length
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <SlidersHorizontal size={13} /> Filters
      </span>
      {filters.map((f) => (
        <Select key={f.id} label={f.label} value={f.value} onChange={f.onChange} options={f.options} icon={f.icon} className="min-w-[160px]" />
      ))}
      {children}
      <div className="ml-auto flex items-center gap-3">
        {rangeLabel && <span className="hidden text-xs text-slate-500 md:inline">Period: <span className="font-medium text-slate-700">{rangeLabel}</span></span>}
        <button
          type="button"
          onClick={onReset}
          disabled={active === 0}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw size={13} /> Reset{active ? ` (${active})` : ''}
        </button>
      </div>
    </div>
  )
}
