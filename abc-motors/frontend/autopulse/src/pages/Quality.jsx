import { useState } from 'react'
import { Award, Bug, Car, CircleCheck, Factory, Gauge, Lightbulb, TriangleAlert, Wrench } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useDashboard } from '../context/DashboardContext'
import { useApi } from '../hooks/useApi'
import { getQualityMetrics } from '../services/api'
import KPICard from '../components/common/KPICard'
import ChartCard from '../components/common/ChartCard'
import Card from '../components/common/Card'
import FilterBar from '../components/common/FilterBar'
import DemoNotice from '../components/common/DemoNotice'
import Skeleton from '../components/common/Skeleton'
import TrendChart from '../components/charts/TrendChart'
import { bandAxis } from '../components/charts/axis'
import BarChartBasic from '../components/charts/BarChartBasic'
import DonutChart from '../components/charts/DonutChart'
import ChartTooltip from '../components/charts/ChartTooltip'
import { AXIS, GRID, SERIES, STATUS_COLORS } from '../components/charts/palette'
import { formatNumber, formatPct } from '../utils/format'

const FPY_TARGET = 96
const fpyAxisProps = (rows) => {
  const { domain, ticks } = bandAxis(rows.map((r) => r.fpy), { include: [FPY_TARGET] })
  return { yDomain: domain, yTicks: ticks }
}

function PlantQualityChart({ data, fleetAvg }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 18, right: 8, bottom: 0, left: 0 }} barCategoryGap="30%">
        <CartesianGrid vertical={false} {...GRID} />
        <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: AXIS.stroke }} tick={{ ...AXIS.tick, fill: '#334155' }} dy={4} />
        <YAxis tickLine={false} axisLine={false} tick={AXIS.tick} width={40} />
        <Tooltip
          cursor={{ fill: 'rgba(148,163,184,0.12)' }}
          content={
            <ChartTooltip
              defaultFormat={(v) => formatNumber(v, 2)}
              extra={(row) => [
                { label: 'First pass yield', value: formatPct(row.fpy, 2) },
                { label: 'Rework hrs / vehicle', value: formatNumber(row.reworkPerVehicle, 2) },
              ]}
            />
          }
        />
        <ReferenceLine y={fleetAvg} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: `Fleet avg ${fleetAvg.toFixed(1)}`, position: 'insideTopLeft', fill: '#64748b', fontSize: 11 }} />
        <Bar dataKey="defectsPer100" name="Defects / 100 vehicles" fill={SERIES[0]} radius={[4, 4, 0, 0]} barSize={36} isAnimationActive={false}>
          <LabelList dataKey="defectsPer100" position="top" formatter={(v) => v.toFixed(1)} style={{ fontSize: 11, fill: '#475569', fontWeight: 500 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default function Quality() {
  const { rangeId, dimensions } = useDashboard()
  const [plantId, setPlantId] = useState('all')
  const [modelId, setModelId] = useState('all')
  const { data, loading } = useApi(getQualityMetrics, { range: rangeId, plantId, modelId })
  const k = data?.kpis
  const isEmpty = data ? data.kpis.totalUnits.value === 0 : undefined
  const ins = data?.insights

  return (
    <div className="space-y-5">
      <FilterBar
        rangeLabel={data?.range.label}
        onReset={() => {
          setPlantId('all')
          setModelId('all')
        }}
        filters={[
          { id: 'plant', label: 'Plant', value: plantId, onChange: setPlantId, icon: Factory, options: [{ value: 'all', label: 'All plants' }, ...dimensions.plants.map((p) => ({ value: p.id, label: p.name }))] },
          { id: 'model', label: 'Vehicle model', value: modelId, onChange: setModelId, icon: Car, options: [{ value: 'all', label: 'All models' }, ...dimensions.vehicles.map((v) => ({ value: v.id, label: v.name }))] },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard label="First Pass Yield" metric={k?.fpy} format={(v) => formatPct(v, 2)} icon={Award} loading={loading} accent="emerald" />
        <KPICard label="Total Defects" metric={k?.totalDefects} format={formatNumber} icon={Bug} loading={loading} lowerIsBetter accent="amber" />
        <KPICard label="Defects per 100 Vehicles" metric={k?.defectsPer100} format={(v) => formatNumber(v, 2)} icon={Gauge} loading={loading} lowerIsBetter />
        <KPICard label="Rework Hours per Vehicle" metric={k?.reworkPerVehicle} format={(v) => `${formatNumber(v, 2)} h`} icon={Wrench} loading={loading} lowerIsBetter accent="violet" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" title="First Pass Yield Trend" subtitle={`% of inspected vehicles passing with zero defects · target ${FPY_TARGET}%`} loading={loading} empty={isEmpty} height={290}>
          {data && (
            <TrendChart
              data={data.fpyTrend}
              series={[{ key: 'fpy', name: 'FPY', color: SERIES[2], type: 'line' }]}
              yFormat={(v) => `${v.toFixed(1)}%`}
              tooltipFormat={(v) => `${v.toFixed(2)}%`}
              {...fpyAxisProps(data.fpyTrend)}
              reference={{ value: FPY_TARGET, label: `Target ${FPY_TARGET}%` }}
              extra={(row) => [{ label: 'Defects / 100 veh.', value: formatNumber(row.defectsPer100, 2) }]}
            />
          )}
        </ChartCard>

        <ChartCard title="Defect Severity Distribution" subtitle="Defects logged at end-of-line inspection" loading={loading} empty={isEmpty} height={290}>
          {data && (
            <DonutChart data={data.bySeverity.map((s) => ({ ...s, color: STATUS_COLORS[s.name] }))} valueKey="count" format={formatNumber} centerLabel="Defects" />
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Defects by Category" subtitle="Count of defects, Dim_Defect category" loading={loading} empty={isEmpty} height={280}>
          {data && (
            <BarChartBasic
              data={data.byCategory}
              dataKey="count"
              name="Defects"
              layout="vertical"
              valueFormat={formatNumber}
              showLabels
              barSize={20}
              categoryWidth={110}
              color={SERIES[1]}
            />
          )}
        </ChartCard>

        <ChartCard title="Plant-wise Quality Comparison" subtitle="Defects per 100 vehicles · lower is better" loading={loading} empty={isEmpty} height={280}>
          {data && <PlantQualityChart data={data.plantQuality} fleetAvg={ins.fleetDefectsPer100} />}
        </ChartCard>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card
          className="xl:col-span-3"
          title={
            <span className="flex items-center gap-2">
              <Lightbulb size={15} className="text-amber-500" /> Quality Insights
            </span>
          }
          subtitle="Plants and models ≥15% above the fleet defect rate for the selected period and filters"
        >
          {!data ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <div className="space-y-2.5">
              {ins.flagged.length === 0 ? (
                <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-100">
                  <CircleCheck size={16} /> No plant or model is materially above the fleet average for this selection.
                </div>
              ) : (
                ins.flagged.map((f) => (
                  <div key={`${f.kind}-${f.id}`} className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2.5">
                    <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber-600" />
                    <div className="min-w-0 flex-1 text-[13px]">
                      <p className="font-medium text-slate-900">
                        {f.kind} <span className="font-semibold">{f.name}</span> runs at {formatNumber(f.defectsPer100, 1)} defects / 100 vehicles
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {((f.ratio - 1) * 100).toFixed(0)}% above the fleet average of {formatNumber(ins.fleetDefectsPer100, 1)} · FPY {formatPct(f.fpy, 2)} vs {formatPct(ins.fleetFpy, 2)} fleet
                      </p>
                    </div>
                    <span className="tabular shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">×{f.ratio.toFixed(2)}</span>
                  </div>
                ))
              )}
              {ins.best.slice(0, 2).map((b) => (
                <div key={`best-${b.kind}-${b.id}`} className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50/50 px-3 py-2.5">
                  <CircleCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                  <p className="text-[13px] text-slate-700">
                    <span className="font-medium text-slate-900">{b.kind} {b.name}</span> is a benchmark — {formatNumber(b.defectsPer100, 1)} defects / 100, {((1 - b.ratio) * 100).toFixed(0)}% below fleet average.
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-2" title="Top Defect Codes" subtitle="Highest-volume Dim_Defect codes" noPadding>
          {!data ? (
            <Skeleton className="m-4 h-28" />
          ) : (
            <table className="w-full text-[13px]">
              <tbody className="tabular divide-y divide-slate-100">
                {data.topDefects.map((d) => (
                  <tr key={d.defectId}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-800">{d.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{d.defectId} · {d.category}</p>
                    </td>
                    <td className="px-2 py-2.5">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[d.severity] }} />
                        {d.severity}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <p className="font-semibold text-slate-900">{formatNumber(d.count)}</p>
                      <p className="text-[11px] text-slate-400">{d.share.toFixed(1)}%</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <DemoNotice />
    </div>
  )
}
