/**
 * AutoPulse — DEMONSTRATION DATA
 * ------------------------------------------------------------------
 * Everything in this file is synthetic, generated deterministically
 * from a fixed seed so the demo is identical on every load.
 * It mirrors the shape of the Gold layer (5 dimensions + 2 facts) so
 * that services/api.js can later swap it for real Athena-backed
 * API responses without touching the UI.
 */

export const IS_DEMO_DATA = true
export const DATA_START = '2024-06-01'
export const DATA_AS_OF = '2026-12-15'
export const LAST_REFRESH = '2026-12-15T06:42:00+05:30'

/* ---------------- deterministic PRNG ---------------- */
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20261219)
const between = (lo, hi) => lo + rand() * (hi - lo)
const jitter = (v, pct) => v * (1 + (rand() * 2 - 1) * pct)

/* ---------------- dimensions ---------------- */

export const DIM_PLANT = [
  { plantId: 'PLT-PUN', name: 'Pune', state: 'Maharashtra', capacityPerDay: 360, efficiency: 1.0, defectFactor: 0.9 },
  { plantId: 'PLT-CHN', name: 'Chennai', state: 'Tamil Nadu', capacityPerDay: 320, efficiency: 1.06, defectFactor: 1.22 },
  { plantId: 'PLT-SND', name: 'Sanand', state: 'Gujarat', capacityPerDay: 220, efficiency: 1.12, defectFactor: 1.35 },
  { plantId: 'PLT-MNS', name: 'Manesar', state: 'Haryana', capacityPerDay: 300, efficiency: 0.95, defectFactor: 0.8 },
]

export const DIM_VEHICLE = [
  { modelId: 'VH-AUR', model: 'Aurora', segment: 'Sedan', fuel: 'Petrol', basePrice: 1150000, stdHours: 18.5, defectBias: 1.0 },
  { modelId: 'VH-VTX', model: 'Vertex', segment: 'SUV', fuel: 'Diesel', basePrice: 1680000, stdHours: 23.0, defectBias: 1.05 },
  { modelId: 'VH-NMB', model: 'Nimbus', segment: 'Hatchback', fuel: 'Petrol', basePrice: 720000, stdHours: 14.5, defectBias: 0.85 },
  { modelId: 'VH-TTN', model: 'Titan', segment: 'Pickup', fuel: 'Diesel', basePrice: 1950000, stdHours: 27.0, defectBias: 1.1 },
  { modelId: 'VH-VLT', model: 'Volt EV', segment: 'EV SUV', fuel: 'Electric', basePrice: 2240000, stdHours: 21.5, defectBias: 1.45 },
]

export const DIM_DEALER = [
  { dealerId: 'DLR-001', name: 'Sahyadri Motors', city: 'Mumbai', region: 'West' },
  { dealerId: 'DLR-002', name: 'Deccan Auto Hub', city: 'Pune', region: 'West' },
  { dealerId: 'DLR-003', name: 'Capital Wheels', city: 'New Delhi', region: 'North' },
  { dealerId: 'DLR-004', name: 'Punjab Autoworld', city: 'Chandigarh', region: 'North' },
  { dealerId: 'DLR-005', name: 'Coromandel Cars', city: 'Chennai', region: 'South' },
  { dealerId: 'DLR-006', name: 'Garden City Motors', city: 'Bengaluru', region: 'South' },
  { dealerId: 'DLR-007', name: 'Charminar Automotive', city: 'Hyderabad', region: 'South' },
  { dealerId: 'DLR-008', name: 'Hooghly Motors', city: 'Kolkata', region: 'East' },
  { dealerId: 'DLR-009', name: 'Kalinga Auto', city: 'Bhubaneswar', region: 'East' },
  { dealerId: 'DLR-010', name: 'Sabarmati Cars', city: 'Ahmedabad', region: 'West' },
]

export const DIM_DEFECT = [
  { defectId: 'DF-PNT-01', name: 'Paint orange peel', category: 'Paint & Finish', severity: 'Minor', reworkHrs: 0.8 },
  { defectId: 'DF-PNT-02', name: 'Paint run / sag', category: 'Paint & Finish', severity: 'Minor', reworkHrs: 1.1 },
  { defectId: 'DF-ELE-01', name: 'Harness connector unseated', category: 'Electrical', severity: 'Major', reworkHrs: 1.6 },
  { defectId: 'DF-ELE-02', name: 'BMS communication fault', category: 'Electrical', severity: 'Critical', reworkHrs: 4.2 },
  { defectId: 'DF-ASM-01', name: 'Torque out of spec', category: 'Assembly', severity: 'Major', reworkHrs: 1.4 },
  { defectId: 'DF-ASM-02', name: 'Missing fastener', category: 'Assembly', severity: 'Major', reworkHrs: 0.9 },
  { defectId: 'DF-BDY-01', name: 'Panel gap / flush', category: 'Body & Panel', severity: 'Minor', reworkHrs: 1.2 },
  { defectId: 'DF-BDY-02', name: 'Weld spatter', category: 'Body & Panel', severity: 'Minor', reworkHrs: 0.7 },
  { defectId: 'DF-PWT-01', name: 'Fluid leak at test', category: 'Powertrain', severity: 'Critical', reworkHrs: 3.6 },
  { defectId: 'DF-INT-01', name: 'Trim squeak / rattle', category: 'Interior', severity: 'Minor', reworkHrs: 0.6 },
]

/* Which plant builds which models (share of plant volume) */
const PLANT_MIX = {
  'PLT-PUN': { 'VH-AUR': 0.4, 'VH-VTX': 0.35, 'VH-NMB': 0.25 },
  'PLT-CHN': { 'VH-NMB': 0.45, 'VH-AUR': 0.3, 'VH-TTN': 0.25 },
  'PLT-SND': { 'VH-VLT': 0.6, 'VH-NMB': 0.4 },
  'PLT-MNS': { 'VH-VTX': 0.4, 'VH-TTN': 0.3, 'VH-AUR': 0.3 },
}

/* Defect-code weights; EVs skew to electrical */
function defectWeights(modelId) {
  return DIM_DEFECT.map((d) => {
    let w = 1
    if (d.category === 'Electrical') w = modelId === 'VH-VLT' ? 3.2 : 1
    if (d.defectId === 'DF-ELE-02') w = modelId === 'VH-VLT' ? 1.4 : 0.05
    if (d.defectId === 'DF-PWT-01') w = modelId === 'VH-VLT' ? 0.05 : 0.45
    if (d.category === 'Paint & Finish') w *= 1.5
    if (d.category === 'Body & Panel') w *= modelId === 'VH-TTN' ? 1.6 : 1.1
    return w
  })
}

/* ---------------- date helpers (UTC, ISO strings) ---------------- */
export const toDate = (iso) => new Date(iso + 'T00:00:00Z')
export const toISO = (d) => d.toISOString().slice(0, 10)
export const addDays = (iso, n) => {
  const d = toDate(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return toISO(d)
}

/* Seasonality: festive peak Sep–Nov, financial-year-end push in March */
const MONTH_FACTOR = [0.92, 0.95, 1.08, 0.9, 0.93, 0.94, 0.95, 0.98, 1.08, 1.2, 1.15, 0.97]
const SALES_MONTH_FACTOR = [0.88, 0.92, 1.1, 0.86, 0.9, 0.92, 0.93, 0.97, 1.12, 1.32, 1.2, 0.95]

/* Dim_Date */
export const DIM_DATE = (() => {
  const out = []
  for (let iso = DATA_START; iso <= DATA_AS_OF; iso = addDays(iso, 1)) {
    const d = toDate(iso)
    const m = d.getUTCMonth()
    out.push({
      date: iso,
      year: d.getUTCFullYear(),
      month: m + 1,
      quarter: Math.floor(m / 3) + 1,
      dayOfWeek: d.getUTCDay(),
      isWorkingDay: d.getUTCDay() !== 0,
    })
  }
  return out
})()

/* ---------------- Fact_Production ---------------- */
export const FACT_PRODUCTION = (() => {
  const rows = []
  let orderSeq = 100000
  DIM_DATE.forEach((dd, dayIdx) => {
    if (!dd.isWorkingDay) return
    const growth = 1 + dayIdx / DIM_DATE.length * 0.09
    const satFactor = dd.dayOfWeek === 6 ? 0.55 : 1
    DIM_PLANT.forEach((plant) => {
      // occasional line stoppage
      const stoppage = rand() < 0.015 ? 0.35 : 1
      // quality improvement programme over time (defects trend down slowly)
      const qualityTrend = 1.12 - (dayIdx / DIM_DATE.length) * 0.22
      Object.entries(PLANT_MIX[plant.plantId]).forEach(([modelId, share]) => {
        const vehicle = DIM_VEHICLE.find((v) => v.modelId === modelId)
        const units = Math.max(
          0,
          Math.round(jitter(plant.capacityPerDay * share * 0.82 * MONTH_FACTOR[dd.month - 1] * growth * satFactor * stoppage, 0.12)),
        )
        if (units === 0) return
        const hrsPerUnit = vehicle.stdHours * plant.efficiency * jitter(1, 0.06)
        const actualHours = +(units * hrsPerUnit).toFixed(1)

        const defectRate = 0.052 * plant.defectFactor * vehicle.defectBias * qualityTrend
        const defectCount = Math.max(0, Math.round(units * jitter(defectRate, 0.45)))

        // distribute defects across codes
        const weights = defectWeights(modelId)
        const totalW = weights.reduce((a, b) => a + b, 0)
        const defects = {}
        let reworkHours = 0
        for (let i = 0; i < defectCount; i++) {
          let r = rand() * totalW
          let k = 0
          while (r > weights[k]) { r -= weights[k]; k++ }
          const def = DIM_DEFECT[k]
          defects[def.defectId] = (defects[def.defectId] || 0) + 1
          reworkHours += def.reworkHrs * jitter(1, 0.25)
        }
        // vehicles with >=1 defect (some vehicles carry multiple)
        const vehiclesWithDefect = Math.min(units, Math.round(defectCount * between(0.78, 0.9)))
        rows.push({
          productionOrderId: `PO-${orderSeq++}`,
          date: dd.date,
          plantId: plant.plantId,
          modelId,
          unitsProduced: units,
          inspectedUnits: units,
          firstPassUnits: units - vehiclesWithDefect,
          actualHours,
          reworkHours: +reworkHours.toFixed(1),
          defectCount,
          defects,
        })
      })
    })
  })
  return rows
})()

/* ---------------- Fact_Sales ---------------- */
const DEALER_WEIGHT = [1.25, 0.95, 1.35, 0.75, 1.05, 1.2, 0.95, 0.8, 0.55, 0.85]
const MODEL_DEMAND = { 'VH-AUR': 1.0, 'VH-VTX': 1.15, 'VH-NMB': 1.35, 'VH-TTN': 0.55, 'VH-VLT': 0.62 }

export const FACT_SALES = (() => {
  const rows = []
  let invoiceSeq = 500000
  DIM_DATE.forEach((dd, dayIdx) => {
    const growth = 1 + (dayIdx / DIM_DATE.length) * 0.11
    const dow = dd.dayOfWeek === 0 ? 1.25 : dd.dayOfWeek === 6 ? 1.18 : 0.94
    const festive = dd.month >= 9 && dd.month <= 11
    DIM_DEALER.forEach((dealer, di) => {
      DIM_VEHICLE.forEach((v) => {
        // EV demand ramps faster
        const evRamp = v.modelId === 'VH-VLT' ? 0.7 + (dayIdx / DIM_DATE.length) * 0.75 : 1
        const mean = 10.2 * DEALER_WEIGHT[di] * MODEL_DEMAND[v.modelId] * SALES_MONTH_FACTOR[dd.month - 1] * growth * dow * evRamp
        const unitsSold = Math.max(0, Math.round(jitter(mean, 0.35)))
        if (unitsSold === 0) return
        const unitPrice = v.basePrice * jitter(1.02, 0.025) * (1 + (dayIdx / DIM_DATE.length) * 0.035)
        const grossAmount = Math.round(unitsSold * unitPrice)
        const discountPct = (festive ? 0.058 : 0.034) * jitter(1, 0.3) * (v.modelId === 'VH-VLT' ? 0.6 : 1)
        const discountAmount = Math.round(grossAmount * discountPct)
        rows.push({
          invoiceId: `INV-${invoiceSeq++}`,
          date: dd.date,
          dealerId: dealer.dealerId,
          modelId: v.modelId,
          unitsSold,
          grossAmount,
          discountAmount,
          netSalesAmount: grossAmount - discountAmount,
        })
      })
    })
  })
  return rows
})()

/* ---------------- Reconciliation / pipeline (demo) ---------------- */
/*
 * One entry per incremental load per fact table. goldBefore/goldAfter are
 * the Gold fact row counts before and after the merge. Status is NOT stored
 * here — it is derived in calculations.js from the counts.
 */
export const INGESTION_RUNS = [
  {
    day: 1, label: 'Day 1', loadType: 'Full load', runDate: '2026-12-13', startedAt: '2026-12-13T02:00:00+05:30',
    production: { file: 'production_day1.csv', source: 12480, silverValid: 12312, rejected: 168, duplicates: 54, inserted: 12312, updated: 0, deleted: 0, goldBefore: 0, goldAfter: 12312 },
    sales: { file: 'sales_day1.csv', source: 18960, silverValid: 18741, rejected: 219, duplicates: 87, inserted: 18741, updated: 0, deleted: 0, goldBefore: 0, goldAfter: 18741 },
  },
  {
    day: 2, label: 'Day 2', loadType: 'Incremental', runDate: '2026-12-14', startedAt: '2026-12-14T02:00:00+05:30',
    production: { file: 'production_day2.csv', source: 3240, silverValid: 3198, rejected: 42, duplicates: 11, inserted: 2890, updated: 308, deleted: 0, goldBefore: 12312, goldAfter: 15202 },
    sales: { file: 'sales_day2.csv', source: 4620, silverValid: 4566, rejected: 54, duplicates: 19, inserted: 4116, updated: 438, deleted: 12, goldBefore: 18741, goldAfter: 22845 },
  },
  {
    day: 3, label: 'Day 3', loadType: 'Incremental', runDate: '2026-12-15', startedAt: '2026-12-15T02:00:00+05:30',
    production: { file: 'production_day3.csv', source: 2960, silverValid: 2911, rejected: 49, duplicates: 8, inserted: 2640, updated: 241, deleted: 30, goldBefore: 15202, goldAfter: 17812 },
    // NOTE: intentionally inconsistent — 3 Silver rows never reached Gold. Demonstrates failure detection.
    sales: { file: 'sales_day3.csv', source: 4410, silverValid: 4352, rejected: 58, duplicates: 14, inserted: 3895, updated: 448, deleted: 6, goldBefore: 22845, goldAfter: 26734 },
  },
]

export const PIPELINE_LOGS = [
  { id: 'jr_8f21', ts: '2026-12-15T06:42:00+05:30', job: 'dashboard_cache_refresh', layer: 'Dashboard', status: 'success', durationSec: 38, records: null, message: 'Metric cache refreshed from Gold views' },
  { id: 'jr_8f20', ts: '2026-12-15T06:31:00+05:30', job: 'recon_fact_sales', layer: 'Gold', status: 'failed', durationSec: 12, records: 26734, message: 'Row-count mismatch: expected 26,737, found 26,734 (Δ −3)' },
  { id: 'jr_8f1f', ts: '2026-12-15T06:30:00+05:30', job: 'recon_fact_production', layer: 'Gold', status: 'success', durationSec: 9, records: 17812, message: 'Counts reconciled across Bronze → Silver → Gold' },
  { id: 'jr_8f1e', ts: '2026-12-15T05:58:00+05:30', job: 'gold_merge_fact_sales', layer: 'Gold', status: 'warning', durationSec: 214, records: 4349, message: 'MERGE completed; 3 rows skipped on late-arriving dealer key' },
  { id: 'jr_8f1d', ts: '2026-12-15T05:51:00+05:30', job: 'gold_merge_fact_production', layer: 'Gold', status: 'success', durationSec: 176, records: 2881, message: 'MERGE completed (2,640 ins / 241 upd / 30 del)' },
  { id: 'jr_8f1c', ts: '2026-12-15T04:12:00+05:30', job: 'silver_clean_sales', layer: 'Silver', status: 'success', durationSec: 402, records: 4352, message: '58 rows quarantined, 14 duplicates removed' },
  { id: 'jr_8f1b', ts: '2026-12-15T04:05:00+05:30', job: 'silver_clean_production', layer: 'Silver', status: 'success', durationSec: 351, records: 2911, message: '49 rows quarantined, 8 duplicates removed' },
  { id: 'jr_8f1a', ts: '2026-12-15T02:14:00+05:30', job: 'bronze_ingest_sales', layer: 'Bronze', status: 'success', durationSec: 64, records: 4410, message: 's3://abc-motors-bronze/sales/2026-12-15/' },
  { id: 'jr_8f19', ts: '2026-12-15T02:11:00+05:30', job: 'bronze_ingest_production', layer: 'Bronze', status: 'success', durationSec: 51, records: 2960, message: 's3://abc-motors-bronze/production/2026-12-15/' },
  { id: 'jr_8e77', ts: '2026-12-14T05:49:00+05:30', job: 'gold_merge_fact_sales', layer: 'Gold', status: 'success', durationSec: 198, records: 4566, message: 'MERGE completed (4,116 ins / 438 upd / 12 del)' },
  { id: 'jr_8e76', ts: '2026-12-14T05:44:00+05:30', job: 'gold_merge_fact_production', layer: 'Gold', status: 'success', durationSec: 171, records: 3198, message: 'MERGE completed (2,890 ins / 308 upd)' },
  { id: 'jr_8e70', ts: '2026-12-14T02:09:00+05:30', job: 'bronze_ingest_production', layer: 'Bronze', status: 'success', durationSec: 49, records: 3240, message: 's3://abc-motors-bronze/production/2026-12-14/' },
]

export const FAILED_VALIDATIONS = [
  { recordId: 'PO-117842', table: 'production', day: 3, field: 'Units_Produced', value: '-4', rule: 'non_negative', reason: 'Negative unit count' },
  { recordId: 'PO-117901', table: 'production', day: 3, field: 'Plant_ID', value: 'PLT-BLR', rule: 'fk_dim_plant', reason: 'Unknown plant key' },
  { recordId: 'PO-117915', table: 'production', day: 3, field: 'Production_Date', value: '2026-13-02', rule: 'valid_date', reason: 'Unparseable date' },
  { recordId: 'PO-117960', table: 'production', day: 3, field: 'Actual_Hours', value: '', rule: 'not_null', reason: 'Missing actual hours' },
  { recordId: 'INV-604411', table: 'sales', day: 3, field: 'Dealer_ID', value: 'DLR-014', rule: 'fk_dim_dealer', reason: 'Dealer not in Dim_Dealer (late arriving)' },
  { recordId: 'INV-604418', table: 'sales', day: 3, field: 'Discount_Amount', value: '1,920,000', rule: 'discount_lte_gross', reason: 'Discount exceeds gross amount' },
  { recordId: 'INV-604502', table: 'sales', day: 3, field: 'Vehicle_ID', value: 'VH-ZPH', rule: 'fk_dim_vehicle', reason: 'Unknown vehicle model' },
  { recordId: 'INV-604517', table: 'sales', day: 3, field: 'Units_Sold', value: '0', rule: 'positive', reason: 'Zero units on invoice' },
  { recordId: 'INV-604533', table: 'sales', day: 3, field: 'Invoice_Date', value: '2027-01-04', rule: 'not_future', reason: 'Invoice dated in the future' },
  { recordId: 'PO-114220', table: 'production', day: 2, field: 'Defect_Code', value: 'DF-XXX', rule: 'fk_dim_defect', reason: 'Unknown defect code' },
  { recordId: 'INV-598120', table: 'sales', day: 2, field: 'Net_Sales_Amount', value: '1,212,400', rule: 'net_eq_gross_minus_disc', reason: 'Net ≠ Gross − Discount' },
]
