/** Plain card shell for non-chart sections (tables, lists, pipeline) */
export default function Card({ title, subtitle, action, children, className = '', bodyClassName = 'p-4', noPadding }) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={noPadding ? '' : bodyClassName}>{children}</div>
    </section>
  )
}
