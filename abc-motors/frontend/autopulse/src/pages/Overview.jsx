import { Link } from 'react-router-dom'
import { ArrowRight, Award, Car, CircleCheck, CircleX, Factory, IndianRupee, TriangleAlert } from 'lucide-react'
import { useDashboard } from '../context/DashboardContext'
import { useApi } from '../hooks/useApi'
import { getOverviewMetrics } from '../services/api'
import KPICard from '../components/common/KPICard'
import ChartCard from '../components/common/ChartCard'
import Card from '../components/common/Card'
import StatusBadge from '../components/common/StatusBadge'
import DemoNotice from '../components/common/DemoNotice'
import Skeleton from '../components/common/Skeleton'
import TrendChart from '../components/charts/TrendChart'
import { bandAxis } from '../components/charts/axis'
import BarChartBasic from '../components/charts/BarChartBasic'
import DonutChart from '../components/charts/DonutChart'
import PipelineFlow from '../components/charts/PipelineFlow'
import Legend from '../components/charts/Legend'
import { MODEL_COLORS, SERIES } from '../components/charts/palette'
import { formatCompact, formatDateTime, formatINR, formatNumber, formatPct } from '../utils/format'

const FPY_TARGET = 96
const fpyAxisProps = (rows) => {
  const { domain, ticks } = bandAxis(rows.map((r) => r.fpy), { include: [FPY_TARGET] })
  return { yDomain: domain, yTicks: ticks }
}
const GRAN_LABEL = { day: 'Daily', week: 'Weekly', month: 'Monthly' }

function ActivityIcon({ status }) {
  if (status === 'failed') return <CircleX size={15} className="text-red-500" />
  if (status === 'warning') return <TriangleAlert size={15} className="text-amber-500" />
  return <CircleCheck size={15} className="text-emerald-500" />
}

export default function Overview() {
  const { rangeId } = useDashboard()
  const { data, loading } = useApi(getOverviewMetrics, { range: rangeId })
  const k = data?.kpis
  const gran = data?.range.granularity

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard label="Total Production" metric={k?.totalProduction} format={(v) => `${formatNumber(v)}`} icon={Factory} loading={loading} hint="units vs prev. period" />
        <KPICard label="Total Vehicles Sold" metric={k?.vehiclesSold} format={formatNumber} icon={Car} loading={loading} accent="violet" hint="units vs prev. period" />
        <KPICard label="Net Revenue" metric={k?.netRevenue} format={(v) => formatINR(v)} icon={IndianRupee} loading={loading} accent="emerald" />
        <KPICard label="First Pass Yield" metric={k?.fpy} format={(v) => formatPct(v, 2)} icon={Award} loading={loading} accent="amber" />
      </div>

      {/* Hero row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Production vs Sales"
          subtitle={data ? `${GRAN_LABEL[gran]} units · ${data.range.label.toLowerCase()}${gran === 'month' ? ' · latest month is month-to-date' : ''}` : 'Units'}
          loading={loading}
          empty={data ? data.productionVsSales.length === 0 : undefined}
          height={320}
          action={
            <Legend
              items={[
                { label: 'Produced', color: SERIES[0] },
                { label: 'Sold', color: SERIES[1] },
              ]}
            />
          }
        >
          {data && (
            <TrendChart
              data={data.productionVsSales}
              series={[
                { key: 'produced', name: 'Produced', color: SERIES[0], type: 'area' },
                { key: 'sold', name: 'Sold', color: SERIES[1], type: 'line' },
              ]}
              yFormat={formatCompact}
              tooltipFormat={(v) => `${formatNumber(v)} units`}
              extra={(row) => (row.produced && row.sold ? [{ label: 'Sell-through', value: formatPct((100 * row.sold) / row.produced) }] : [])}
            />
          )}
        </ChartCard>

        <ChartCard title="Production by Vehicle Model" subtitle="Share of units built" loading={loading} empty={data ? data.byModel.length === 0 : undefined} height={320}>
          {data && (
            <DonutChart
              data={data.byModel.map((m) => ({ ...m, color: MODEL_COLORS[m.id] }))}
              valueKey="units"
              format={formatNumber}
              centerFormat={formatCompact}
              centerLabel="Units"
            />
          )}
        </ChartCard>
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Plant-wise Production" subtitle="Units produced per plant" loading={loading} empty={data ? data.byPlant.length === 0 : undefined} height={290}>
          {data && (
            <BarChartBasic
              data={data.byPlant}
              dataKey="units"
              name="Units"
              valueFormat={formatNumber}
              axisFormat={formatCompact}
              showLabels
              barSize={36}
              extra={(row) => [
                { label: 'FPY', value: formatPct(row.fpy, 2) },
                { label: 'Avg mfg hrs / unit', value: formatNumber(row.avgMfgHours, 1) },
              ]}
            />
          )}
        </ChartCard>

        <ChartCard
          title="Manufacturing Quality Trend"
          subtitle={`First pass yield (%) · target ${FPY_TARGET}%`}
          loading={loading}
          empty={data ? data.qualityTrend.length === 0 : undefined}
          height={290}
        >
          {data && (
            <TrendChart
              data={data.qualityTrend}
              series={[{ key: 'fpy', name: 'FPY', color: SERIES[2], type: 'line' }]}
              yFormat={(v) => `${v.toFixed(1)}%`}
              tooltipFormat={(v) => `${v.toFixed(2)}%`}
              {...fpyAxisProps(data.qualityTrend)}
              reference={{ value: FPY_TARGET, label: `Target ${FPY_TARGET}%` }}
              extra={(row) => [{ label: 'Defects / 100 veh.', value: formatNumber(row.defectsPer100, 2) }]}
            />
          )}
        </ChartCard>

        <Card
          title="Recent Activity"
          subtitle="Pipeline jobs & alerts"
          className="lg:col-span-2 xl:col-span-1"
          action={
            <Link to="/reconciliation" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
              All logs <ArrowRight size={12} />
            </Link>
          }
          noPadding
        >
          {!data ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : (
            <ol className="divide-y divide-slate-100">
              {data.activity.map((a) => (
                <li key={a.id} className="flex gap-3 px-4 py-2.5">
                  <span className="mt-0.5">
                    <ActivityIcon status={a.status} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-mono text-[12px] font-medium text-slate-800">{a.job}</p>
                      <span className="whitespace-nowrap text-[11px] text-slate-400">{formatDateTime(a.ts).split(', ')[1]}</span>
                    </div>
                    <p className="truncate text-xs text-slate-500" title={a.message}>{a.message}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      {/* Pipeline row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Data Pipeline Status"
          subtitle="Medallion architecture on AWS · row counts after the latest load"
          action={
            data && <StatusBadge status={data.latestRun.passed ? 'success' : 'warning'} label={data.latestRun.passed ? 'All layers healthy' : 'Gold needs attention'} />
          }
        >
          {data ? <PipelineFlow stages={data.pipeline.stages} /> : <Skeleton className="h-24 w-full" />}
        </Card>

        <Card
          title="Latest Ingestion"
          subtitle={data ? `${data.latestRun.label} · ${data.latestRun.loadType} · ${formatDateTime(data.latestRun.startedAt)} IST` : 'Loading…'}
          action={
            <Link to="/reconciliation" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
              Details <ArrowRight size={12} />
            </Link>
          }
        >
          {!data ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <div className="space-y-3">
              {['production', 'sales'].map((t) => {
                const l = data.latestRun[t]
                const validPct = (100 * l.silverValid) / l.source
                return (
                  <div key={t}>
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-xs font-medium text-slate-700">{l.file}</p>
                      <StatusBadge status={l.passed ? 'success' : 'failed'} size="xs" label={l.passed ? 'Reconciled' : `Δ ${l.variance} rows`} />
                    </div>
                    <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${validPct.toFixed(1)}% valid`}>
                      <span className="bg-emerald-500" style={{ width: `${validPct}%` }} />
                      <span className="ml-[2px] bg-red-400" style={{ width: `${100 - validPct}%` }} />
                    </div>
                    <p className="tabular mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>{formatNumber(l.source)} source</span>
                      <span className="text-emerald-700">{formatNumber(l.silverValid)} valid</span>
                      <span className="text-red-600">{formatNumber(l.rejected)} rejected</span>
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      <DemoNotice />
    </div>
  )
}
