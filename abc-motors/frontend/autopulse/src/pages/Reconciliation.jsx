import { useMemo, useState } from 'react'
import { CircleCheck, CircleX, Database, FileWarning, Layers, ShieldCheck, Ban } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { getReconciliationMetrics } from '../services/api'
import Card from '../components/common/Card'
import StatusBadge from '../components/common/StatusBadge'
import Skeleton from '../components/common/Skeleton'
import EmptyState from '../components/common/EmptyState'
import DemoNotice from '../components/common/DemoNotice'
import PipelineFlow from '../components/charts/PipelineFlow'
import { formatDate, formatDateTime, formatDuration, formatNumber, formatPct } from '../utils/format'

function StatTile({ label, value, sub, icon: Icon, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    amber: 'bg-amber-50 text-amber-600',
  }
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <span className={`flex h-7 w-7 items-center justify-center rounded-md ${tones[tone]}`}>
          <Icon size={15} />
        </span>
      </div>
      <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  )
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-md bg-slate-100 p-0.5" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex h-7 items-center gap-1.5 rounded px-3 text-xs font-medium transition ${
            value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

function ReconTable({ runs, table }) {
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full min-w-[880px] text-left text-[13px]">
        <thead>
          <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
            <th className="px-4 py-2.5 font-semibold">Load</th>
            <th className="px-3 py-2.5 text-right font-semibold">Source</th>
            <th className="px-3 py-2.5 text-right font-semibold">Silver valid</th>
            <th className="px-3 py-2.5 text-right font-semibold">Rejected</th>
            <th className="px-3 py-2.5 text-right font-semibold">Inserted</th>
            <th className="px-3 py-2.5 text-right font-semibold">Updated</th>
            <th className="px-3 py-2.5 text-right font-semibold">Deleted</th>
            <th className="px-3 py-2.5 text-right font-semibold">Gold rows</th>
            <th className="px-3 py-2.5 text-right font-semibold">Variance</th>
            <th className="px-4 py-2.5 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="tabular divide-y divide-slate-50">
          {runs.map((r) => {
            const l = r[table]
            return (
              <tr key={r.day} className={l.passed ? 'hover:bg-slate-50/70' : 'bg-red-50/40'}>
                <td className="px-4 py-2.5">
                  <p className="font-medium text-slate-800">{r.label}</p>
                  <p className="text-[11px] text-slate-400">{r.loadType} · {formatDate(r.runDate)}</p>
                </td>
                <td className="px-3 py-2.5 text-right text-slate-700">{formatNumber(l.source)}</td>
                <td className="px-3 py-2.5 text-right text-slate-700">{formatNumber(l.silverValid)}</td>
                <td className="px-3 py-2.5 text-right">
                  <span className="text-red-600">{formatNumber(l.rejected)}</span>
                  <span className="ml-1 text-[11px] text-slate-400">{formatPct(l.rejectRate)}</span>
                </td>
                <td className="px-3 py-2.5 text-right text-emerald-700">+{formatNumber(l.inserted)}</td>
                <td className="px-3 py-2.5 text-right text-blue-700">{formatNumber(l.updated)}</td>
                <td className="px-3 py-2.5 text-right text-slate-600">{l.deleted ? `−${formatNumber(l.deleted)}` : '0'}</td>
                <td className="px-3 py-2.5 text-right">
                  <span className="text-slate-400">{formatNumber(l.goldBefore)} → </span>
                  <span className="font-semibold text-slate-900">{formatNumber(l.goldAfter)}</span>
                </td>
                <td className={`px-3 py-2.5 text-right font-semibold ${l.passed ? 'text-slate-400' : 'text-red-600'}`}>{l.passed ? '0' : `Δ ${l.variance}`}</td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={l.passed ? 'passed' : 'mismatch'} size="xs" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function Reconciliation() {
  const { data } = useApi(getReconciliationMetrics)
  const [day, setDay] = useState(3)
  const [table, setTable] = useState('sales')
  const [logFilter, setLogFilter] = useState('all')
  const [valTable, setValTable] = useState('all')

  const run = data?.runs.find((r) => r.day === day)
  const load = run?.[table]

  const stages = useMemo(() => {
    if (!load) return []
    const [bs, sg, gb] = load.checks
    return [
      {
        id: 'bronze', name: 'Bronze', detail: 'S3 raw landing', records: load.source, status: 'success', statusLabel: 'Ingested',
        metrics: [
          { label: 'File', value: load.file },
          { label: 'Load type', value: run.loadType },
        ],
      },
      {
        id: 'silver', name: 'Silver', detail: 'Glue clean · validate · dedupe', records: load.silverValid, status: bs.passed ? 'success' : 'failed', statusLabel: bs.passed ? 'Counts balance' : undefined,
        metrics: [
          { label: 'Quarantined', value: formatNumber(load.rejected), tone: 'bad' },
          { label: 'Duplicates removed', value: formatNumber(load.duplicates), tone: 'warn' },
          { label: 'Valid rate', value: formatPct(100 - load.rejectRate, 2), tone: 'good' },
        ],
      },
      {
        id: 'gold', name: 'Gold', detail: `Fact_${table === 'sales' ? 'Sales' : 'Production'} MERGE`, records: load.goldAfter, status: sg.passed && gb.passed ? 'success' : 'failed', statusLabel: sg.passed && gb.passed ? 'Merged' : 'Merge incomplete',
        metrics: [
          { label: 'Inserted', value: `+${formatNumber(load.inserted)}`, tone: 'good' },
          { label: 'Updated', value: formatNumber(load.updated) },
          { label: 'Deleted', value: load.deleted ? `−${formatNumber(load.deleted)}` : '0' },
        ],
      },
      {
        id: 'dashboard', name: 'Reconciliation', detail: '3 count checks', records: null, recordsLabel: `${load.checks.filter((c) => c.passed).length} / 3 checks passed`, status: load.passed ? 'success' : 'failed', statusLabel: load.passed ? 'Reconciled' : `Variance ${load.variance} rows`,
        metrics: load.checks.map((c) => ({ label: c.label, value: c.passed ? 'Pass' : `Δ ${c.variance}`, tone: c.passed ? 'good' : 'bad' })),
      },
    ]
  }, [load, run, table])

  const logs = data ? data.logs.filter((l) => logFilter === 'all' || l.status === logFilter) : []
  const validations = data ? data.failedValidations.filter((v) => valTable === 'all' || v.table === valTable) : []

  if (!data) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[104px]" />)}
        </div>
        <Skeleton className="h-72" />
        <Skeleton className="h-60" />
      </div>
    )
  }

  const t = data.totals
  const failedRuns = data.runs.filter((r) => !r.passed)

  return (
    <div className="space-y-5">
      {failedRuns.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <CircleX size={18} className="mt-0.5 shrink-0 text-red-600" />
          <div className="text-[13px]">
            <p className="font-semibold text-red-900">Reconciliation failed for {failedRuns.map((r) => r.label).join(', ')}</p>
            <p className="mt-0.5 text-red-800/80">
              {failedRuns.map((r) => ['production', 'sales'].filter((x) => !r[x].passed).map((x) => `Fact_${x === 'sales' ? 'Sales' : 'Production'}: ${r[x].variance} Silver rows not accounted for in Gold`).join('; ')).join(' · ')}. Check late-arriving dimension keys before publishing.
            </p>
          </div>
          <button type="button" onClick={() => { setDay(failedRuns[0].day); setTable(failedRuns[0].sales.passed ? 'production' : 'sales') }} className="ml-auto shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-100">
            Inspect
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <StatTile label="Source records" value={formatNumber(t.source)} sub="Bronze · 3 days × 2 feeds" icon={Database} tone="blue" />
        <StatTile label="Valid Silver records" value={formatNumber(t.silverValid)} sub={`${formatPct((100 * t.silverValid) / t.source, 2)} pass validation`} icon={ShieldCheck} tone="emerald" />
        <StatTile label="Rejected / quarantined" value={formatNumber(t.rejected)} sub={`${formatPct((100 * t.rejected) / t.source, 2)} of source`} icon={Ban} tone="red" />
        <StatTile label="Gold fact rows" value={formatNumber(t.goldProduction + t.goldSales)} sub={`Production ${formatNumber(t.goldProduction)} · Sales ${formatNumber(t.goldSales)}`} icon={Layers} tone="amber" />
        <StatTile
          label="Checks passed"
          value={`${data.checksPassed} / ${data.checksTotal}`}
          sub={`+${formatNumber(t.inserted)} ins · ${formatNumber(t.updated)} upd · −${formatNumber(t.deleted)} del`}
          icon={data.checksPassed === data.checksTotal ? CircleCheck : FileWarning}
          tone={data.checksPassed === data.checksTotal ? 'emerald' : 'red'}
        />
      </div>

      {/* Ingestion day status */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {data.runs.map((r) => (
          <button
            key={r.day}
            type="button"
            onClick={() => setDay(r.day)}
            className={`rounded-lg border bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
              day === r.day ? 'border-blue-500 ring-2 ring-blue-500/15' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">{r.label}</p>
                <p className="text-xs text-slate-500">{r.loadType} · {formatDateTime(r.startedAt)} IST</p>
              </div>
              <StatusBadge status={r.passed ? 'success' : 'failed'} label={r.passed ? 'Reconciled' : 'Failed'} />
            </div>
            <div className="tabular mt-3 grid grid-cols-2 gap-2 text-xs">
              {['production', 'sales'].map((x) => (
                <div key={x} className="rounded-md bg-slate-50 px-2.5 py-2">
                  <p className="flex items-center justify-between font-medium capitalize text-slate-600">
                    {x}
                    {r[x].passed ? <CircleCheck size={13} className="text-emerald-500" aria-label="passed" /> : <CircleX size={13} className="text-red-500" aria-label="failed" />}
                  </p>
                  <p className="mt-0.5 text-slate-900">
                    {formatNumber(r[x].source)} <span className="text-slate-400">→</span> {formatNumber(r[x].silverValid)}
                  </p>
                  <p className="text-[11px] text-red-600">{formatNumber(r[x].rejected)} rejected</p>
                </div>
              ))}
            </div>
          </button>
        ))}
      </div>

      <Card
        title={`Pipeline Lineage · ${run.label} · Fact_${table === 'sales' ? 'Sales' : 'Production'}`}
        subtitle="Record flow through the medallion layers with reconciliation checks"
        action={
          <Segmented
            value={table}
            onChange={setTable}
            options={[
              { value: 'production', label: 'Production' },
              { value: 'sales', label: 'Sales' },
            ]}
          />
        }
      >
        <PipelineFlow stages={stages} size="large" />
        <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-3">
          {load.checks.map((c) => (
            <div key={c.id} className={`rounded-md px-3 py-2 text-xs ring-1 ${c.passed ? 'bg-emerald-50/50 ring-emerald-100' : 'bg-red-50 ring-red-200'}`}>
              <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                {c.passed ? <CircleCheck size={13} className="text-emerald-600" /> : <CircleX size={13} className="text-red-600" />}
                {c.label}
              </p>
              <p className="tabular mt-1 text-slate-600">
                Expected {formatNumber(c.expected)} · Actual {formatNumber(c.actual)}
                {!c.passed && <span className="font-semibold text-red-700"> · Δ {c.variance}</span>}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-slate-400">
          Rules: Source = Silver valid + Rejected · Silver valid = Inserted + Updated + Deleted · Gold after = Gold before + Inserted − Deleted
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        <Card title="Production Reconciliation" subtitle="Fact_Production · per incremental load" noPadding>
          <ReconTable runs={data.runs} table="production" />
        </Card>
        <Card title="Sales Reconciliation" subtitle="Fact_Sales · per incremental load" noPadding>
          <ReconTable runs={data.runs} table="sales" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card
          className="xl:col-span-3"
          title="Pipeline Execution Logs"
          subtitle="Glue jobs and reconciliation runs"
          noPadding
          action={
            <Segmented
              value={logFilter}
              onChange={setLogFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'failed', label: 'Failed' },
                { value: 'warning', label: 'Warning' },
                { value: 'success', label: 'Success' },
              ]}
            />
          }
        >
          {logs.length === 0 ? (
            <EmptyState title="No log entries" message="No jobs match this status." />
          ) : (
            <div className="scroll-thin max-h-[420px] overflow-auto">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-2.5 font-semibold">Time (IST)</th>
                    <th className="px-3 py-2.5 font-semibold">Job</th>
                    <th className="px-3 py-2.5 font-semibold">Layer</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Records</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Duration</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="tabular divide-y divide-slate-50">
                  {logs.map((l) => (
                    <tr key={l.id} className="align-top hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">{formatDateTime(l.ts)}</td>
                      <td className="px-3 py-2.5">
                        <p className="font-mono text-xs font-medium text-slate-800">{l.job}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{l.message}</p>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{l.layer}</td>
                      <td className="px-3 py-2.5 text-right text-slate-700">{l.records === null ? '—' : formatNumber(l.records)}</td>
                      <td className="px-3 py-2.5 text-right text-slate-500">{formatDuration(l.durationSec)}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={l.status} size="xs" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          className="xl:col-span-2"
          title="Failed Validation Records"
          subtitle="Quarantined rows · sample"
          noPadding
          action={
            <Segmented
              value={valTable}
              onChange={setValTable}
              options={[
                { value: 'all', label: 'All' },
                { value: 'production', label: 'Prod.' },
                { value: 'sales', label: 'Sales' },
              ]}
            />
          }
        >
          {validations.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="scroll-thin max-h-[420px] divide-y divide-slate-100 overflow-auto">
              {validations.map((v) => (
                <li key={v.recordId} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-slate-800">{v.recordId}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">{v.rule}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">
                    <span className="font-medium">{v.field}</span> = <span className="font-mono text-red-600">{v.value === '' ? 'NULL' : v.value}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {v.reason} · Day {v.day} · {v.table}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <DemoNotice />
    </div>
  )
}
