/**
 * AutoPulse API service layer
 * ------------------------------------------------------------------
 * The UI only ever talks to these functions. Today they compute from
 * local DEMONSTRATION data; to go live, set VITE_API_BASE_URL and
 * flip USE_MOCK to false — each function already has its REST path.
 *
 * The backend (e.g. API Gateway + Lambda) should query the Gold layer
 * via Athena. Never call AWS directly from the browser and never ship
 * AWS credentials in frontend code.
 */
import {
  DIM_PLANT, DIM_VEHICLE, DIM_DEALER, DIM_DEFECT,
  FACT_PRODUCTION, FACT_SALES, INGESTION_RUNS, PIPELINE_LOGS, FAILED_VALIDATIONS,
  DATA_AS_OF, LAST_REFRESH, IS_DEMO_DATA,
} from '../data/mockData'
import {
  resolveRange, filterRows, productionKpis, salesKpis, withDeltas, timeSeries,
  productionByPlant, productionByModel, markPartialLast, defectsBy, topDefectCodes,
  salesByDealer, salesByModel, revenueByRegion, qualityInsights, reconcileRuns,
} from '../data/calculations'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
const USE_MOCK = !API_BASE_URL
const MOCK_LATENCY_MS = 320

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

async function request(path, params = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== 'all')).toString()
  const res = await fetch(`${API_BASE_URL}${path}${qs ? `?${qs}` : ''}`, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`)
  return res.json()
}

/** Wrap a mock resolver so live mode is a one-line switch */
function endpoint(path, mockResolver) {
  return async (params = {}) => {
    if (!USE_MOCK) return request(path, params)
    await delay(MOCK_LATENCY_MS)
    return mockResolver(params)
  }
}

const windows = (rangeId) => {
  const range = resolveRange(rangeId, DATA_AS_OF)
  return {
    range,
    cur: { start: range.start, end: range.end },
    prev: { start: range.prevStart, end: range.prevEnd },
  }
}

const prodReduce = (b) => ({ produced: productionKpis(b).totalUnits })
const salesReduce = (b) => ({ sold: salesKpis(b).unitsSold })
const qualityReduce = (b) => {
  const k = productionKpis(b)
  return { fpy: +k.fpy.toFixed(2), defectsPer100: +k.defectsPer100.toFixed(2) }
}

/* ------------------------------------------------------------------ */

export const getMeta = endpoint('/api/meta', () => ({
  isDemoData: IS_DEMO_DATA,
  dataAsOf: DATA_AS_OF,
  lastRefresh: LAST_REFRESH,
  pipelineHealthy: reconcileRuns(INGESTION_RUNS).every((r) => r.passed),
}))

export const getDimensions = endpoint('/api/dimensions', () => ({
  plants: DIM_PLANT.map(({ plantId, name, state }) => ({ id: plantId, name, state })),
  vehicles: DIM_VEHICLE.map(({ modelId, model, segment }) => ({ id: modelId, name: model, segment })),
  dealers: DIM_DEALER.map(({ dealerId, name, city, region }) => ({ id: dealerId, name, city, region })),
}))

export const getOverviewMetrics = endpoint('/api/metrics/overview', ({ range: rangeId = '12m' }) => {
  const { range, cur, prev } = windows(rangeId)
  const p = filterRows(FACT_PRODUCTION, cur)
  const pPrev = filterRows(FACT_PRODUCTION, prev)
  const s = filterRows(FACT_SALES, cur)
  const sPrev = filterRows(FACT_SALES, prev)
  const pk = withDeltas(productionKpis(p), productionKpis(pPrev))
  const sk = withDeltas(salesKpis(s), salesKpis(sPrev))
  const runs = reconcileRuns(INGESTION_RUNS)
  const latest = runs[runs.length - 1]
  return {
    range,
    kpis: {
      totalProduction: pk.totalUnits,
      vehiclesSold: sk.unitsSold,
      netRevenue: sk.netRevenue,
      fpy: pk.fpy,
    },
    productionVsSales: markPartialLast(timeSeries([{ rows: p, reduce: prodReduce }, { rows: s, reduce: salesReduce }], range.granularity), range.granularity, DATA_AS_OF),
    byPlant: productionByPlant(p, DIM_PLANT),
    byModel: productionByModel(p, DIM_VEHICLE),
    qualityTrend: markPartialLast(timeSeries([{ rows: p, reduce: qualityReduce }], range.granularity), range.granularity, DATA_AS_OF),
    pipeline: {
      stages: [
        { id: 'bronze', name: 'Bronze', detail: 'Raw CSV → S3', records: latest.production.source + latest.sales.source, status: 'success' },
        { id: 'silver', name: 'Silver', detail: 'Glue clean & validate', records: latest.production.silverValid + latest.sales.silverValid, status: 'success' },
        { id: 'gold', name: 'Gold', detail: '5 dims · 2 facts', records: latest.production.goldAfter + latest.sales.goldAfter, status: latest.passed ? 'success' : 'warning' },
        { id: 'dashboard', name: 'Dashboard', detail: 'Athena → API', records: null, status: 'success' },
      ],
    },
    latestRun: latest,
    activity: PIPELINE_LOGS.slice(0, 5),
  }
})

export const getProductionMetrics = endpoint('/api/metrics/production', ({ range: rangeId = '12m', plantId = 'all', modelId = 'all' }) => {
  const { range, cur, prev } = windows(rangeId)
  const p = filterRows(FACT_PRODUCTION, { ...cur, plantId, modelId })
  const pPrev = filterRows(FACT_PRODUCTION, { ...prev, plantId, modelId })
  const trendGranularity = range.days <= 100 ? 'day' : 'week'
  const plantMap = Object.fromEntries(DIM_PLANT.map((x) => [x.plantId, x.name]))
  const modelMap = Object.fromEntries(DIM_VEHICLE.map((x) => [x.modelId, x.model]))
  return {
    range,
    trendGranularity,
    kpis: withDeltas(productionKpis(p), productionKpis(pPrev)),
    trend: markPartialLast(timeSeries([{ rows: p, reduce: prodReduce }], trendGranularity), trendGranularity, DATA_AS_OF),
    byPlant: productionByPlant(p, DIM_PLANT),
    byModel: productionByModel(p, DIM_VEHICLE),
    recentOrders: [...p]
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.productionOrderId.localeCompare(a.productionOrderId)))
      .slice(0, 8)
      .map((r) => ({ ...r, plant: plantMap[r.plantId], model: modelMap[r.modelId] })),
  }
})

export const getQualityMetrics = endpoint('/api/metrics/quality', ({ range: rangeId = '12m', plantId = 'all', modelId = 'all' }) => {
  const { range, cur, prev } = windows(rangeId)
  const p = filterRows(FACT_PRODUCTION, { ...cur, plantId, modelId })
  const pPrev = filterRows(FACT_PRODUCTION, { ...prev, plantId, modelId })
  const SEVERITY_ORDER = ['Critical', 'Major', 'Minor']
  const severity = defectsBy(p, DIM_DEFECT, 'severity').sort((a, b) => SEVERITY_ORDER.indexOf(a.name) - SEVERITY_ORDER.indexOf(b.name))
  return {
    range,
    kpis: withDeltas(productionKpis(p), productionKpis(pPrev)),
    fpyTrend: markPartialLast(timeSeries([{ rows: p, reduce: qualityReduce }], range.granularity), range.granularity, DATA_AS_OF),
    byCategory: defectsBy(p, DIM_DEFECT, 'category'),
    bySeverity: severity,
    plantQuality: productionByPlant(p, DIM_PLANT),
    modelQuality: productionByModel(p, DIM_VEHICLE),
    topDefects: topDefectCodes(p, DIM_DEFECT, 5),
    insights: qualityInsights(p, DIM_PLANT, DIM_VEHICLE),
  }
})

export const getSalesMetrics = endpoint('/api/metrics/sales', ({ range: rangeId = '12m', dealerId = 'all', modelId = 'all' }) => {
  const { range, cur, prev } = windows(rangeId)
  const s = filterRows(FACT_SALES, { ...cur, dealerId, modelId })
  const sPrev = filterRows(FACT_SALES, { ...prev, dealerId, modelId })
  return {
    range,
    kpis: withDeltas(salesKpis(s), salesKpis(sPrev)),
    revenueTrend: markPartialLast(
      timeSeries([{ rows: s, reduce: (b) => { const k = salesKpis(b); return { revenue: k.netRevenue, units: k.unitsSold } } }], range.granularity),
      range.granularity,
      DATA_AS_OF,
    ),
    byDealer: salesByDealer(s, DIM_DEALER),
    byModel: salesByModel(s, DIM_VEHICLE),
    byRegion: revenueByRegion(s, DIM_DEALER),
  }
})

export const getReconciliationMetrics = endpoint('/api/metrics/reconciliation', () => {
  const runs = reconcileRuns(INGESTION_RUNS)
  const totals = runs.reduce(
    (acc, r) => {
      for (const t of ['production', 'sales']) {
        acc.source += r[t].source
        acc.silverValid += r[t].silverValid
        acc.rejected += r[t].rejected
        acc.inserted += r[t].inserted
        acc.updated += r[t].updated
        acc.deleted += r[t].deleted
      }
      return acc
    },
    { source: 0, silverValid: 0, rejected: 0, inserted: 0, updated: 0, deleted: 0 },
  )
  const latest = runs[runs.length - 1]
  return {
    runs,
    totals: { ...totals, goldProduction: latest.production.goldAfter, goldSales: latest.sales.goldAfter },
    checksPassed: runs.flatMap((r) => [...r.production.checks, ...r.sales.checks]).filter((c) => c.passed).length,
    checksTotal: runs.length * 6,
    logs: PIPELINE_LOGS,
    failedValidations: FAILED_VALIDATIONS,
  }
})

export const getNotifications = endpoint('/api/notifications', () => {
  const fromLogs = PIPELINE_LOGS.filter((l) => l.status !== 'success').map((l) => ({
    id: l.id,
    ts: l.ts,
    severity: l.status === 'failed' ? 'failed' : 'warning',
    title: l.status === 'failed' ? `${l.job} failed` : `${l.job} completed with warnings`,
    body: l.message,
    link: '/reconciliation',
  }))
  const q = qualityInsights(filterRows(FACT_PRODUCTION, windows('30d').cur), DIM_PLANT, DIM_VEHICLE)
  const fromQuality = q.flagged.slice(0, 2).map((f, i) => ({
    id: `q_${f.id}`,
    ts: `${DATA_AS_OF}T07:0${i}:00+05:30`,
    severity: 'warning',
    title: `High defect rate: ${f.kind} ${f.name}`,
    body: `${f.defectsPer100.toFixed(1)} defects / 100 vehicles — ${(f.ratio * 100 - 100).toFixed(0)}% above fleet average (30 days)`,
    link: '/quality',
  }))
  return [...fromQuality, ...fromLogs].sort((a, b) => (a.ts < b.ts ? 1 : -1))
})
