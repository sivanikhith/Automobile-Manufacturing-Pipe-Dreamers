/**
 * Pure KPI + aggregation logic. No React, no UI, no data imports.
 * Every function takes fact/dimension rows as arguments so it can run
 * on mock data today and on API payloads (or move server-side) later.
 */

/* ===================== date ranges ===================== */

export const RANGE_PRESETS = [
  { id: '30d', label: 'Last 30 days', days: 30 },
  { id: '90d', label: 'Last 90 days', days: 90 },
  { id: '6m', label: 'Last 6 months', days: 183 },
  { id: '12m', label: 'Last 12 months', days: 365 },
  { id: 'ytd', label: 'Year to date' },
]

const toDate = (iso) => new Date(iso + 'T00:00:00Z')
const toISO = (d) => d.toISOString().slice(0, 10)
const addDays = (iso, n) => {
  const d = toDate(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return toISO(d)
}
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000)

/** Resolve a preset into current + immediately-preceding comparison window. */
export function resolveRange(presetId, asOf) {
  const preset = RANGE_PRESETS.find((p) => p.id === presetId) || RANGE_PRESETS[3]
  const end = asOf
  const rawStart = preset.id === 'ytd' ? `${asOf.slice(0, 4)}-01-01` : addDays(asOf, -(preset.days - 1))
  const rawLen = daysBetween(rawStart, end) + 1
  const granularity = rawLen <= 31 ? 'day' : rawLen <= 120 ? 'week' : 'month'
  // Snap the window start to a bucket boundary so the first bucket is never partial
  const start = granularity === 'day' ? rawStart : bucketKey(rawStart, granularity).padEnd(10, '-01').slice(0, 10)
  const len = daysBetween(start, end) + 1
  const prevEnd = addDays(start, -1)
  const prevStart = addDays(prevEnd, -(len - 1))
  return { id: preset.id, label: preset.label, start, end, prevStart, prevEnd, days: len, granularity }
}

/* ===================== filtering ===================== */

export function filterRows(rows, { start, end, plantId, modelId, dealerId } = {}) {
  return rows.filter(
    (r) =>
      (!start || r.date >= start) &&
      (!end || r.date <= end) &&
      (!plantId || plantId === 'all' || r.plantId === plantId) &&
      (!modelId || modelId === 'all' || r.modelId === modelId) &&
      (!dealerId || dealerId === 'all' || r.dealerId === dealerId),
  )
}

/* ===================== primitives ===================== */

const sum = (rows, key) => rows.reduce((acc, r) => acc + (r[key] || 0), 0)
const safeDiv = (a, b) => (b ? a / b : 0)

export function groupBy(rows, keyFn) {
  const map = new Map()
  for (const r of rows) {
    const k = keyFn(r)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(r)
  }
  return map
}

/** % change; null when there is no comparable prior value */
export function pctChange(current, previous) {
  if (previous === null || previous === undefined || previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

/* ===================== KPI formulas ===================== */

/**
 * Production KPIs
 *  Production Volume        = SUM(Units_Produced)
 *  Avg Manufacturing Hours  = SUM(Actual_Hours) / SUM(Units_Produced)
 *  First Pass Yield         = 100 * SUM(First_Pass_Flag) / COUNT(inspected vehicles)
 *  Defects per 100 Vehicles = 100 * SUM(Defect_Count) / SUM(Units_Produced)
 *  Rework Hours per Vehicle = SUM(Rework_Hours) / SUM(Units_Produced)
 */
export function productionKpis(rows) {
  const units = sum(rows, 'unitsProduced')
  const hours = sum(rows, 'actualHours')
  const rework = sum(rows, 'reworkHours')
  const defects = sum(rows, 'defectCount')
  const firstPass = sum(rows, 'firstPassUnits')
  const inspected = sum(rows, 'inspectedUnits')
  return {
    totalUnits: units,
    totalHours: hours,
    avgMfgHours: safeDiv(hours, units),
    totalReworkHours: rework,
    productionOrders: rows.length,
    fpy: safeDiv(100 * firstPass, inspected),
    totalDefects: defects,
    defectsPer100: safeDiv(100 * defects, units),
    reworkPerVehicle: safeDiv(rework, units),
  }
}

/**
 * Sales KPIs
 *  Total Vehicles Sold   = SUM(Units_Sold)
 *  Net Revenue           = SUM(Net_Sales_Amount)
 *  Average Selling Price = SUM(Net_Sales_Amount) / SUM(Units_Sold)
 *  Discount Rate         = 100 * SUM(Discount_Amount) / SUM(Gross_Amount)
 */
export function salesKpis(rows) {
  const units = sum(rows, 'unitsSold')
  const net = sum(rows, 'netSalesAmount')
  const gross = sum(rows, 'grossAmount')
  const discount = sum(rows, 'discountAmount')
  return {
    unitsSold: units,
    netRevenue: net,
    grossRevenue: gross,
    totalDiscount: discount,
    asp: safeDiv(net, units),
    discountRate: safeDiv(100 * discount, gross),
  }
}

/** Attach % change vs a previous-period KPI object */
export function withDeltas(current, previous) {
  const out = {}
  for (const k of Object.keys(current)) {
    out[k] = { value: current[k], change: pctChange(current[k], previous?.[k]) }
  }
  return out
}

/* ===================== time bucketing ===================== */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function bucketKey(iso, granularity) {
  if (granularity === 'month') return iso.slice(0, 7)
  if (granularity === 'week') {
    const d = toDate(iso)
    const dow = (d.getUTCDay() + 6) % 7 // Monday = 0
    d.setUTCDate(d.getUTCDate() - dow)
    return toISO(d)
  }
  return iso
}

export function bucketLabel(key, granularity) {
  if (granularity === 'month') {
    const [y, m] = key.split('-')
    return `${MONTHS[+m - 1]} '${y.slice(2)}`
  }
  const d = toDate(key)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/**
 * Generic series builder: buckets each row-set by date, then applies a
 * reducer to each bucket. Returns a sorted array of { key, label, ...metrics }.
 */
export function timeSeries(sources, granularity) {
  const merged = new Map()
  for (const { rows, reduce } of sources) {
    const groups = groupBy(rows, (r) => bucketKey(r.date, granularity))
    for (const [key, bucket] of groups) {
      merged.set(key, { ...(merged.get(key) || { key, label: bucketLabel(key, granularity) }), ...reduce(bucket) })
    }
  }
  return [...merged.values()].sort((a, b) => (a.key < b.key ? -1 : 1))
}

/** Flag the last bucket when the data window ends before that bucket does */
export function markPartialLast(series, granularity, asOf) {
  if (!series.length || granularity === 'day') return series
  const next = addDays(asOf, 1)
  const complete = granularity === 'month' ? next.slice(8) === '01' : toDate(next).getUTCDay() === 1
  if (complete) return series
  return series.map((p, i) => (i === series.length - 1 ? { ...p, partial: true } : p))
}

/* ===================== dimensional breakdowns ===================== */

export function productionByPlant(rows, plants) {
  const g = groupBy(rows, (r) => r.plantId)
  return plants
    .map((p) => {
      const k = productionKpis(g.get(p.plantId) || [])
      return { id: p.plantId, name: p.name, units: k.totalUnits, avgMfgHours: k.avgMfgHours, totalHours: k.totalHours, fpy: k.fpy, defectsPer100: k.defectsPer100, reworkPerVehicle: k.reworkPerVehicle, defects: k.totalDefects }
    })
    .filter((d) => d.units > 0)
}

export function productionByModel(rows, vehicles) {
  const g = groupBy(rows, (r) => r.modelId)
  return vehicles
    .map((v) => {
      const k = productionKpis(g.get(v.modelId) || [])
      return { id: v.modelId, name: v.model, segment: v.segment, units: k.totalUnits, fpy: k.fpy, defectsPer100: k.defectsPer100, defects: k.totalDefects }
    })
    .filter((d) => d.units > 0)
}

/** Explode per-row defect maps and roll up by a Dim_Defect attribute */
export function defectsBy(rows, defectsDim, attr) {
  const byId = Object.fromEntries(defectsDim.map((d) => [d.defectId, d]))
  const totals = new Map()
  for (const r of rows) {
    for (const [id, count] of Object.entries(r.defects || {})) {
      const key = byId[id]?.[attr] ?? 'Unknown'
      totals.set(key, (totals.get(key) || 0) + count)
    }
  }
  return [...totals.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}

export function topDefectCodes(rows, defectsDim, limit = 5) {
  const counts = defectsBy(rows, defectsDim, 'defectId')
  const byId = Object.fromEntries(defectsDim.map((d) => [d.defectId, d]))
  const total = counts.reduce((a, b) => a + b.count, 0)
  return counts.slice(0, limit).map((c) => ({ ...byId[c.name], count: c.count, share: safeDiv(100 * c.count, total) }))
}

export function salesByDealer(rows, dealers) {
  const g = groupBy(rows, (r) => r.dealerId)
  return dealers
    .map((d) => {
      const k = salesKpis(g.get(d.dealerId) || [])
      return { id: d.dealerId, name: d.name, city: d.city, region: d.region, units: k.unitsSold, revenue: k.netRevenue, asp: k.asp, discountRate: k.discountRate }
    })
    .filter((d) => d.units > 0)
    .sort((a, b) => b.revenue - a.revenue)
}

export function salesByModel(rows, vehicles) {
  const g = groupBy(rows, (r) => r.modelId)
  return vehicles
    .map((v) => {
      const k = salesKpis(g.get(v.modelId) || [])
      return { id: v.modelId, name: v.model, units: k.unitsSold, revenue: k.netRevenue, asp: k.asp }
    })
    .filter((d) => d.units > 0)
}

export function revenueByRegion(rows, dealers) {
  const regionOf = Object.fromEntries(dealers.map((d) => [d.dealerId, d.region]))
  const g = groupBy(rows, (r) => regionOf[r.dealerId])
  return [...g.entries()]
    .map(([region, rs]) => {
      const k = salesKpis(rs)
      return { name: region, revenue: k.netRevenue, units: k.unitsSold }
    })
    .sort((a, b) => b.revenue - a.revenue)
}

/**
 * Flag plants/models whose defect rate is materially above the
 * fleet average for the same filter window.
 */
export function qualityInsights(rows, plants, vehicles, threshold = 1.15) {
  const overall = productionKpis(rows)
  const avg = overall.defectsPer100
  const flag = (items, kind) =>
    items
      .filter((i) => i.units >= 50)
      .map((i) => ({ kind, id: i.id, name: i.name, defectsPer100: i.defectsPer100, fpy: i.fpy, ratio: safeDiv(i.defectsPer100, avg) }))
  const all = [...flag(productionByPlant(rows, plants), 'Plant'), ...flag(productionByModel(rows, vehicles), 'Model')]
  return {
    fleetDefectsPer100: avg,
    fleetFpy: overall.fpy,
    flagged: all.filter((i) => i.ratio >= threshold).sort((a, b) => b.ratio - a.ratio),
    best: all.filter((i) => i.ratio < 0.9).sort((a, b) => a.ratio - b.ratio),
  }
}

/* ===================== reconciliation ===================== */

/**
 * Validates one incremental load of one fact table across layers.
 *  1. Bronze → Silver:  source = silverValid + rejected
 *  2. Silver → Gold:    silverValid = inserted + updated + deleted
 *  3. Gold balance:     goldAfter  = goldBefore + inserted − deleted
 */
export function reconcileLoad(load) {
  const silverAccounted = load.silverValid + load.rejected
  const mergeAccounted = load.inserted + load.updated + load.deleted
  const goldExpected = load.goldBefore + load.inserted - load.deleted
  const checks = [
    { id: 'bronze_silver', label: 'Bronze → Silver', expected: load.source, actual: silverAccounted, variance: silverAccounted - load.source },
    { id: 'silver_gold', label: 'Silver → Gold', expected: load.silverValid, actual: mergeAccounted, variance: mergeAccounted - load.silverValid },
    { id: 'gold_balance', label: 'Gold balance', expected: goldExpected, actual: load.goldAfter, variance: load.goldAfter - goldExpected },
  ].map((c) => ({ ...c, passed: c.variance === 0 }))
  const passed = checks.every((c) => c.passed)
  return {
    ...load,
    checks,
    passed,
    status: passed ? 'success' : 'failed',
    rejectRate: safeDiv(100 * load.rejected, load.source),
    variance: checks.reduce((a, c) => a + Math.abs(c.variance), 0),
  }
}

export function reconcileRuns(runs) {
  return runs.map((run) => {
    const production = reconcileLoad(run.production)
    const sales = reconcileLoad(run.sales)
    const passed = production.passed && sales.passed
    return { ...run, production, sales, passed, status: passed ? 'success' : 'failed' }
  })
}
