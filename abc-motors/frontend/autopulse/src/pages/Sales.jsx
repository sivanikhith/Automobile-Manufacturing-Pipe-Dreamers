import { useState } from 'react'
import { Car, IndianRupee, Percent, Store, Tag } from 'lucide-react'
import { useDashboard } from '../context/DashboardContext'
import { useApi } from '../hooks/useApi'
import { getSalesMetrics } from '../services/api'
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
import { formatCompact, formatINR, formatINRAxis, formatNumber, formatPct } from '../utils/format'

const GRAN_LABEL = { day: 'Daily', week: 'Weekly', month: 'Monthly' }

export default function Sales() {
  const { rangeId, dimensions } = useDashboard()
  const [dealerId, setDealerId] = useState('all')
  const [modelId, setModelId] = useState('all')
  const { data, loading } = useApi(getSalesMetrics, { range: rangeId, dealerId, modelId })
  const k = data?.kpis
  const isEmpty = data ? data.kpis.unitsSold.value === 0 : undefined
  const maxRevenue = data ? Math.max(...data.byDealer.map((d) => d.revenue), 1) : 1

  return (
    <div className="space-y-5">
      <FilterBar
        rangeLabel={data?.range.label}
        onReset={() => {
          setDealerId('all')
          setModelId('all')
        }}
        filters={[
          { id: 'dealer', label: 'Dealer', value: dealerId, onChange: setDealerId, icon: Store, options: [{ value: 'all', label: 'All dealers' }, ...dimensions.dealers.map((d) => ({ value: d.id, label: `${d.name} · ${d.city}` }))] },
          { id: 'model', label: 'Vehicle model', value: modelId, onChange: setModelId, icon: Car, options: [{ value: 'all', label: 'All models' }, ...dimensions.vehicles.map((v) => ({ value: v.id, label: v.name }))] },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard label="Total Vehicles Sold" metric={k?.unitsSold} format={formatNumber} icon={Car} loading={loading} accent="violet" />
        <KPICard label="Net Revenue" metric={k?.netRevenue} format={(v) => formatINR(v)} icon={IndianRupee} loading={loading} accent="emerald" />
        <KPICard label="Average Selling Price" metric={k?.asp} format={(v) => formatINR(v)} icon={Tag} loading={loading} hint="net, per vehicle" />
        <KPICard label="Discount Rate" metric={k?.discountRate} format={(v) => formatPct(v, 2)} icon={Percent} loading={loading} lowerIsBetter accent="amber" hint="of gross · vs prev." />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={`${data ? GRAN_LABEL[data.range.granularity] : 'Monthly'} Revenue Trend`}
          subtitle={data ? `Net sales amount (₹) · ${data.range.label.toLowerCase()}${data.range.granularity === 'month' ? ' · latest month is month-to-date' : ''}` : 'Net sales amount'}
          loading={loading}
          empty={isEmpty}
          height={300}
        >
          {data && (
            <TrendChart
              data={data.revenueTrend}
              series={[{ key: 'revenue', name: 'Net revenue', color: SERIES[0], type: 'area' }]}
              yFormat={formatINRAxis}
              tooltipFormat={(v) => formatINR(v)}
              extra={(row) => [
                { label: 'Units sold', value: formatNumber(row.units) },
                { label: 'ASP', value: formatINR(row.revenue / row.units) },
              ]}
            />
          )}
        </ChartCard>

        <ChartCard title="Model Sales Distribution" subtitle="Units sold by vehicle model" loading={loading} empty={isEmpty} height={300}>
          {data && (
            <DonutChart data={data.byModel.map((m) => ({ ...m, color: MODEL_COLORS[m.id] }))} valueKey="units" format={formatNumber} centerFormat={formatCompact} centerLabel="Units" />
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <ChartCard className="lg:col-span-3" title="Dealer-wise Sales" subtitle="Net revenue by dealer" loading={loading} empty={isEmpty} height={340}>
          {data && (
            <BarChartBasic
              data={data.byDealer}
              dataKey="revenue"
              name="Net revenue"
              layout="vertical"
              categoryWidth={140}
              valueFormat={(v) => formatINR(v)}
              axisFormat={formatINRAxis}
              barSize={16}
              showLabels
              labelFormat={formatINRAxis}
              extra={(row) => [
                { label: 'Units sold', value: formatNumber(row.units) },
                { label: 'City / region', value: `${row.city} · ${row.region}` },
              ]}
            />
          )}
        </ChartCard>

        <ChartCard className="lg:col-span-2" title="Revenue by Region" subtitle="Net revenue, dealer region" loading={loading} empty={isEmpty} height={340}>
          {data && (
            <BarChartBasic
              data={data.byRegion}
              dataKey="revenue"
              name="Net revenue"
              valueFormat={(v) => formatINR(v)}
              axisFormat={formatINRAxis}
              color={SERIES[2]}
              barSize={40}
              showLabels
              labelFormat={formatINRAxis}
              extra={(row) => [{ label: 'Units sold', value: formatNumber(row.units) }]}
            />
          )}
        </ChartCard>
      </div>

      <Card title="Dealer Leaderboard" subtitle="Ranked by net revenue for the current filters" noPadding>
        {!data ? (
          <div className="h-40" />
        ) : data.byDealer.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="w-10 px-4 py-2.5 font-semibold">#</th>
                  <th className="px-4 py-2.5 font-semibold">Dealer</th>
                  <th className="px-4 py-2.5 font-semibold">Region</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Units</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Net revenue</th>
                  <th className="hidden px-4 py-2.5 font-semibold md:table-cell">Share of top dealer</th>
                  <th className="px-4 py-2.5 text-right font-semibold">ASP</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Discount</th>
                </tr>
              </thead>
              <tbody className="tabular divide-y divide-slate-50">
                {data.byDealer.map((d, i) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-800">{d.name}</p>
                      <p className="text-[11px] text-slate-400">{d.id} · {d.city}</p>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{d.region}</td>
                    <td className="px-4 py-2.5 text-right text-slate-700">{formatNumber(d.units)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900">{formatINR(d.revenue)}</td>
                    <td className="hidden px-4 py-2.5 md:table-cell">
                      <div className="h-1.5 w-full max-w-[160px] rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-blue-500" style={{ width: `${(100 * d.revenue) / maxRevenue}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600">{formatINR(d.asp)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-600">{formatPct(d.discountRate, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <DemoNotice />
    </div>
  )
}
