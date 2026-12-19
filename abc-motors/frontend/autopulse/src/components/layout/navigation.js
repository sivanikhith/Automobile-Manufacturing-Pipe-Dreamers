import { Factory, GitCompareArrows, IndianRupee, LayoutDashboard, ShieldCheck } from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/production', label: 'Production', icon: Factory },
  { to: '/quality', label: 'Quality', icon: ShieldCheck },
  { to: '/sales', label: 'Sales', icon: IndianRupee },
  { to: '/reconciliation', label: 'Reconciliation', icon: GitCompareArrows },
]
