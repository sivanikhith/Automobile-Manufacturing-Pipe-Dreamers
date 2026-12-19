import { Info } from 'lucide-react'

export default function DemoNotice() {
  return (
    <p className="flex items-center gap-1.5 pt-2 text-xs text-slate-400">
      <Info size={12} aria-hidden />
      Demonstration data — synthetic figures generated for the ABC Motors hackathon prototype. Not live production data.
    </p>
  )
}
