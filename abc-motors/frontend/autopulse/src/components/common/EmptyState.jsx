import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'No data for this selection', message = 'Try widening the date range or clearing filters.', icon: Icon = Inbox }) {
  return (
    <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon size={18} />
      </span>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="max-w-xs text-xs text-slate-500">{message}</p>
    </div>
  )
}
