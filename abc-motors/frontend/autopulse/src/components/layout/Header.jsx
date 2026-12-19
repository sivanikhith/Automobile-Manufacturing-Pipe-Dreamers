import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, CalendarRange, ChevronRight, CircleX, Clock, FlaskConical, TriangleAlert } from 'lucide-react'
import { useDashboard } from '../../context/DashboardContext'
import { RANGE_PRESETS, resolveRange } from '../../data/calculations'
import { getNotifications } from '../../services/api'
import { Select } from '../common/FilterBar'
import { formatDate, formatDateTime } from '../../utils/format'
import { NAV_ITEMS } from './navigation'

const PAGE_META = {
  '/': { title: 'Overview', subtitle: 'Plant-to-dealer performance at a glance' },
  '/production': { title: 'Production', subtitle: 'Output, throughput and manufacturing hours' },
  '/quality': { title: 'Quality', subtitle: 'First pass yield, defects and rework' },
  '/sales': { title: 'Sales', subtitle: 'Dealer sales, revenue and pricing' },
  '/reconciliation': { title: 'Reconciliation', subtitle: 'Incremental load integrity across Bronze → Silver → Gold' },
}

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside()
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [ref, onOutside])
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [readIds, setReadIds] = useState(() => new Set())
  const ref = useRef(null)
  const navigate = useNavigate()
  useClickOutside(ref, () => setOpen(false))

  useEffect(() => {
    getNotifications().then(setItems)
  }, [])

  const unread = items.filter((i) => !readIds.has(i.id)).length

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        aria-label={`Notifications (${unread} unread)`}
        aria-expanded={open}
      >
        <Bell size={17} />
        {unread > 0 && (
          <span className="tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-[360px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            <button
              type="button"
              onClick={() => setReadIds(new Set(items.map((i) => i.id)))}
              disabled={!unread}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 disabled:text-slate-300"
            >
              Mark all read
            </button>
          </div>
          <ul className="scroll-thin max-h-[360px] divide-y divide-slate-100 overflow-y-auto">
            {items.map((n) => {
              const read = readIds.has(n.id)
              const Icon = n.severity === 'failed' ? CircleX : TriangleAlert
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setReadIds((s) => new Set(s).add(n.id))
                      setOpen(false)
                      navigate(n.link)
                    }}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${read ? 'opacity-60' : ''}`}
                  >
                    <Icon size={16} className={`mt-0.5 shrink-0 ${n.severity === 'failed' ? 'text-red-500' : 'text-amber-500'}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-slate-800">{n.title}</span>
                        {!read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-slate-500">{n.body}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">{formatDateTime(n.ts)} IST</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

function UserMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useClickOutside(ref, () => setOpen(false))
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-semibold text-white ring-2 ring-white shadow-sm"
        aria-label="User menu"
        aria-expanded={open}
      >
        OA
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-56 rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl">
          <div className="px-2.5 py-2">
            <p className="text-sm font-medium text-slate-900">Operations Analyst</p>
            <p className="text-xs text-slate-500">ABC Motors · Demo account</p>
          </div>
          <div className="my-1 border-t border-slate-100" />
          <p className="px-2.5 py-1.5 text-xs text-slate-500">Role: Viewer (all plants, all dealers)</p>
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { pathname } = useLocation()
  const { rangeId, setRangeId, meta } = useDashboard()
  const page = PAGE_META[pathname] || { title: 'Not found', subtitle: '' }
  const nav = NAV_ITEMS.find((n) => n.to === pathname)
  const range = meta ? resolveRange(rangeId, meta.dataAsOf) : null

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="flex h-14 items-center gap-4 px-6">
        <nav className="flex min-w-0 items-center gap-1.5 text-[13px]" aria-label="Breadcrumb">
          <Link to="/" className="text-slate-500 hover:text-slate-800">ABC Motors</Link>
          <ChevronRight size={14} className="text-slate-300" />
          {nav && <nav.icon size={14} className="text-slate-400" />}
          <span className="truncate font-medium text-slate-800">{page.title}</span>
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          <span
            className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200 sm:inline-flex"
            title="All figures are synthetic demonstration data"
          >
            <FlaskConical size={12} /> Demo data
          </span>
          {meta && (
            <span className="hidden items-center gap-1.5 text-xs text-slate-500 xl:inline-flex" title={`Last pipeline refresh ${formatDateTime(meta.lastRefresh)} IST`}>
              <Clock size={13} />
              Data as of <span className="font-medium text-slate-700">{formatDate(meta.dataAsOf)}</span>
              <span className="text-slate-300">·</span> refreshed {formatDateTime(meta.lastRefresh).split(', ')[1]} IST
            </span>
          )}
          <Select
            label="Date range"
            value={rangeId}
            onChange={setRangeId}
            icon={CalendarRange}
            options={RANGE_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            className="w-[168px]"
          />
          <div className="mx-0.5 h-5 w-px bg-slate-200" />
          <Notifications />
          <UserMenu />
        </div>
      </div>
      <div className="flex items-end justify-between gap-4 px-6 pb-4 pt-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{page.title}</h1>
          <p className="mt-0.5 text-[13px] text-slate-500">{page.subtitle}</p>
        </div>
        {range && pathname !== '/reconciliation' && (
          <p className="tabular hidden text-xs text-slate-500 md:block">
            {formatDate(range.start)} – {formatDate(range.end)}
            <span className="text-slate-400"> · compared with {formatDate(range.prevStart)} – {formatDate(range.prevEnd)}</span>
          </p>
        )}
      </div>
    </header>
  )
}
