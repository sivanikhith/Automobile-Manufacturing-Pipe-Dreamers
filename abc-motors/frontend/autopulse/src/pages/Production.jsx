import { useState } from 'react'
import { Car, ClipboardList, Clock, Factory, Wrench } from 'lucide-react'
import { useDashboard } from '../context/DashboardContext'
import { useApi } from '../hooks/useApi'
import { getProductionMetrics } from '../services/api'
import KPICard from '../components/common/KPICard'
import ChartCard from '../components/common/ChartCard'
import Card from '../components/common/Card'
import FilterBar from '../components/common/FilterBar'
import EmptyState from '../components/common/EmptyState'
import DemoNotice from '../components/common/DemoNotice'
import TrendChart from '../components/charts/TrendChart'
import BarChartBasic from '../components/charts/BarChartBasic'
import DonutChart from '../components/charts/DonutChart'
import { MODEL_COLORS, SERIES } from '../components/charts/palette'
import { formatCompact, formatDate, formatNumber, formatPct } from '../utils/format'

export default function Production() {
  const { rangeId, dimensions } = useDashboard()
  const [plantId, setPlantId] = useState('all')
  const [modelId, setModelId] = useState('all')
  const { data, loading } = useApi(getProductionMetrics, { range: rangeId, plantId, modelId })
  const k = data?.kpis
  const isEmpty = data ? data.kpis.totalUnits.value === 0 : undefined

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
        <KPICard label="Total Units Produced" metric={k?.totalUnits} format={formatNumber} icon={Factory} loading={loading} />
        <KPICard label="Avg Manufacturing Hours" metric={k?.avgMfgHours} format={(v) => `${formatNumber(v, 2)} h`} icon={Clock} loading={loading} lowerIsBetter accent="violet" hint="per vehicle · vs prev." />
        <KPICard label="Total Rework Hours" metric={k?.totalReworkHours} format={(v) => `${formatNumber(v)} h`} icon={Wrench} loading={loading} lowerIsBetter accent="amber" />
        <KPICard label="Production Orders" metric={k?.productionOrders} format={formatNumber} icon={ClipboardList} loading={loading} accent="emerald" />
      </div>

      <ChartCard
        title={data?.trendGranularity === 'week' ? 'Weekly Production Trend' : 'Daily Production Trend'}
        subtitle={data ? `Units produced · ${data.range.label.toLowerCase()}${data.trendGranularity === 'week' ? ' · weeks start Monday' : ' · Sundays are non-working'}` : 'Units produced'}
        loading={loading}
        empty={isEmpty}
        height={290}
      >
        {data && (
          <TrendChart
            data={data.trend}
            series={[{ key: 'produced', name: 'Units produced', color: SERIES[0], type: 'area' }]}
            yFormat={formatCompact}
            tooltipFormat={(v) => `${formatNumber(v)} units`}
            minTickGap={32}
          />
        )}
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Plant-wise Production" subtitle="Units produced" loading={loading} empty={isEmpty} height={270}>
          {data && (
            <BarChartBasic
              data={data.byPlant}
              dataKey="units"
              name="Units"
              valueFormat={formatNumber}
              axisFormat={formatCompact}
              showLabels
              barSize={34}
              extra={(row) => [{ label: 'Total hours', value: `${formatNumber(row.totalHours)} h` }]}
            />
          )}
        </ChartCard>

        <ChartCard title="Model-wise Distribution" subtitle="Share of units produced" loading={loading} empty={isEmpty} height={270}>
          {data && (
            <DonutChart data={data.byModel.map((m) => ({ ...m, color: MODEL_COLORS[m.id] }))} valueKey="units" format={formatNumber} centerFormat={formatCompact} centerLabel="Units" />
          )}
        </ChartCard>

        <ChartCard title="Manufacturing Hours by Plant" subtitle="Average actual hours per vehicle" loading={loading} empty={isEmpty} height={270}>
          {data && (
            <BarChartBasic
              data={data.byPlant}
              dataKey="avgMfgHours"
              name="Hours / vehicle"
              layout="vertical"
              categoryWidth={70}
              valueFormat={(v) => `${formatNumber(v, 1)} h`}
              color={SERIES[6]}
              showLabels
              barSize={22}
              extra={(row) => [
                { label: 'Total actual hours', value: `${formatNumber(row.totalHours)} h` },
                { label: 'Rework hrs / vehicle', value: `${formatNumber(row.reworkPerVehicle, 2)} h` },
              ]}
            />
          )}
        </ChartCard>
      </div>

      <Card title="Latest Production Orders" subtitle="Most recent rows from Fact_Production for the current filters" noPadding>
        {!data ? (
          <div className="h-40" />
        ) : data.recentOrders.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5 font-semibold">Order</th>
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Plant</th>
                  <th className="px-4 py-2.5 font-semibold">Model</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Units</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actual hrs</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Rework hrs</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Defects</th>
                  <th className="px-4 py-2.5 text-right font-semibold">FPY</th>
                </tr>
              </thead>
              <tbody className="tabular divide-y divide-slate-50">
                {data.recentOrders.map((o) => {
                  const fpy = (100 * o.firstPassUnits) / o.inspectedUnits
                  return (
                    <tr key={o.productionOrderId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-700">{o.productionOrderId}</td>
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(o.date)}</td>
                      <td className="px-4 py-2.5 text-slate-700">{o.plant}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          <span className="h-2 w-2 rounded-sm" style={{ background: MODEL_COLORS[o.modelId] }} />
                          {o.model}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-900">{formatNumber(o.unitsProduced)}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{formatNumber(o.actualHours, 1)}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{formatNumber(o.reworkHours, 1)}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{formatNumber(o.defectCount)}</td>
                      <td className={`px-4 py-2.5 text-right font-medium ${fpy < 95 ? 'text-amber-700' : 'text-slate-700'}`}>{formatPct(fpy)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <DemoNotice />
    </div>
  )
}
