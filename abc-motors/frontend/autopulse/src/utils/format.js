const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 12,34,567 (Indian digit grouping) */
export const formatNumber = (n, digits = 0) =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : digits === 2 ? nf2.format(n) : digits === 1 ? nf1.format(n) : nf0.format(n)

/** ₹ with crore / lakh compaction for headline figures */
export function formatINR(n, { compact = true } = {}) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  if (!compact) return `₹${nf0.format(n)}`
  const abs = Math.abs(n)
  if (abs >= 1e7) return `₹${nf2.format(n / 1e7)} Cr`
  if (abs >= 1e5) return `₹${nf2.format(n / 1e5)} L`
  return `₹${nf0.format(n)}`
}

/** Short axis tick: ₹1,240 Cr / ₹85 L */
export function formatINRAxis(n) {
  const abs = Math.abs(n)
  if (abs >= 1e7) return `₹${nf0.format(n / 1e7)} Cr`
  if (abs >= 1e5) return `₹${nf0.format(n / 1e5)} L`
  return `₹${nf0.format(n)}`
}

export const formatCompact = (n) => {
  const abs = Math.abs(n)
  if (abs >= 1e5) return `${nf1.format(n / 1e5)}L`
  if (abs >= 1e3) return `${nf1.format(n / 1e3)}k`
  return nf0.format(n)
}

export const formatPct = (n, digits = 1) => (n === null || n === undefined ? '—' : `${n.toFixed(digits)}%`)

export const formatHours = (n, digits = 1) => `${formatNumber(n, digits)} h`

export function formatDateTime(iso) {
  const d = new Date(iso)
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })
}

export function formatDate(iso) {
  return new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export const formatDuration = (sec) => (sec >= 60 ? `${Math.floor(sec / 60)}m ${sec % 60}s` : `${sec}s`)
