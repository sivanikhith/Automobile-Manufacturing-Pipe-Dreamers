import { NavLink } from 'react-router-dom'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { NAV_ITEMS } from './navigation'
import { useDashboard } from '../../context/DashboardContext'


function Logo({ collapsed }) {
  return (
    <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-600 shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 13h4l2.5-7 4.5 13 3-7h6" />
        </svg>
      </span>
      {!collapsed && (
        <div className="leading-tight">
          <p className="text-[15px] font-semibold tracking-tight text-white">AutoPulse</p>
          <p className="text-[11px] text-slate-400">Manufacturing Intelligence</p>
        </div>
      )}
    </div>
  )
}

export default function Sidebar({ collapsed, onToggle }) {
  const { meta } = useDashboard()
  const healthy = meta?.pipelineHealthy

  return (
    <aside
      className={`sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-navy-800 bg-navy-900 text-slate-300 transition-[width] duration-200 ${
        collapsed ? 'w-[68px]' : 'w-60'
      }`}
    >
      <div className={`flex h-14 items-center border-b border-white/5 ${collapsed ? 'px-0 justify-center' : 'px-4'}`}>
        <Logo collapsed={collapsed} />
      </div>

      <nav className="flex-1 space-y-0.5 px-2.5 py-4" aria-label="Main">
        {!collapsed && <p className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">Analytics</p>}
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex h-9 items-center gap-3 rounded-md text-[13px] font-medium transition-colors ${collapsed ? 'justify-center px-0' : 'px-2.5'} ${
                isActive ? 'bg-white/[0.08] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute -left-2.5 top-1.5 bottom-1.5 w-[3px] rounded-r bg-blue-500" />}
                <Icon size={17} className={isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'} />
                {!collapsed && <span>{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-white/5 p-2.5">
        <div
          className={`rounded-md bg-white/[0.04] ring-1 ring-white/5 ${collapsed ? 'flex justify-center py-2.5' : 'px-3 py-2.5'}`}
          title={collapsed ? (healthy ? 'Pipeline connected' : 'Pipeline: attention needed') : undefined}
        >
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className={`pulse-dot absolute inline-flex h-full w-full rounded-full ${healthy === false ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            </span>
            {!collapsed && <span className="text-xs font-medium text-slate-200">{healthy === false ? 'Pipeline: attention' : 'Pipeline connected'}</span>}
          </div>
          {!collapsed && (
            <p className="mt-1 pl-4 text-[11px] leading-snug text-slate-500">
              S3 · Glue · Athena
              <br />
              <span className="text-amber-300/80">Demo data mode</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onToggle}
          className={`flex h-8 w-full items-center gap-2 rounded-md text-xs font-medium text-slate-500 transition hover:bg-white/[0.04] hover:text-slate-200 ${collapsed ? 'justify-center' : 'px-2.5'}`}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Collapse</>}
        </button>
      </div>
    </aside>
  )
}
