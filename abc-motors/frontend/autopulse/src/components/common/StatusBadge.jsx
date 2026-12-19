import { CircleCheck, CircleX, LoaderCircle, TriangleAlert, Clock } from 'lucide-react'

const STATUS = {
  success: { label: 'Success', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: CircleCheck },
  passed: { label: 'Reconciled', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: CircleCheck },
  warning: { label: 'Warning', cls: 'bg-amber-50 text-amber-700 ring-amber-200', Icon: TriangleAlert },
  failed: { label: 'Failed', cls: 'bg-red-50 text-red-700 ring-red-200', Icon: CircleX },
  mismatch: { label: 'Mismatch', cls: 'bg-red-50 text-red-700 ring-red-200', Icon: CircleX },
  running: { label: 'Running', cls: 'bg-blue-50 text-blue-700 ring-blue-200', Icon: LoaderCircle },
  pending: { label: 'Pending', cls: 'bg-slate-100 text-slate-600 ring-slate-200', Icon: Clock },
}

/** Status is always icon + text, never colour alone */
export default function StatusBadge({ status = 'pending', label, size = 'sm' }) {
  const s = STATUS[status] || STATUS.pending
  const { Icon } = s
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${s.cls} ${size === 'xs' ? 'text-[11px]' : 'text-xs'}`}>
      <Icon size={size === 'xs' ? 11 : 12} strokeWidth={2.4} className={status === 'running' ? 'animate-spin' : ''} aria-hidden />
      {label || s.label}
    </span>
  )
}
