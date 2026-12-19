# AutoPulse — Manufacturing Intelligence Dashboard

React dashboard for the ABC Motors data-engineering hackathon. It visualises the Gold layer
(Dim_Date, Dim_Vehicle, Dim_Plant, Dim_Dealer, Dim_Defect, Fact_Production, Fact_Sales)
produced by the Bronze → Silver → Gold pipeline on AWS S3 / Glue / Athena.

> **All figures are synthetic demonstration data** (generated deterministically in
> `src/data/mockData.js`). The UI labels this on every page.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the build
```

Node 20+ recommended.

## Stack
React 19 + Vite · Tailwind CSS v4 (`@tailwindcss/vite`) · Recharts · Lucide React · React Router.
Inter is bundled via `@fontsource-variable/inter`, so the app works offline on demo day.

## Structure

```
src/
├── components/
│   ├── layout/   Sidebar, Header, DashboardLayout, navigation.js
│   ├── common/   KPICard, ChartCard, Card, StatusBadge, FilterBar, Skeleton, EmptyState, DemoNotice
│   └── charts/   TrendChart, BarChartBasic, DonutChart, PipelineFlow, ChartTooltip, Legend, palette, axis
├── pages/        Overview, Production, Quality, Sales, Reconciliation
├── data/
│   ├── mockData.js      Demo Gold-layer rows + ingestion runs, logs, failed validations
│   └── calculations.js  All KPI formulas, aggregations and reconciliation rules (pure functions)
├── services/api.js      The only data entry point for the UI
├── hooks/useApi.js      Loading/error state for API calls
├── context/             Global date range + dimension lists
└── utils/format.js      ₹ / Indian digit grouping / dates
```

## KPI formulas (`src/data/calculations.js`)

| KPI | Formula |
|---|---|
| Production volume | `SUM(Units_Produced)` |
| Avg manufacturing hours | `SUM(Actual_Hours) / SUM(Units_Produced)` |
| First pass yield | `100 * SUM(First_Pass_Flag) / COUNT(inspected vehicles)` |
| Defects per 100 vehicles | `100 * SUM(Defect_Count) / SUM(Units_Produced)` |
| Rework hours per vehicle | `SUM(Rework_Hours) / SUM(Units_Produced)` |
| Vehicles sold | `SUM(Units_Sold)` |
| Net revenue | `SUM(Net_Sales_Amount)` |
| Average selling price | `SUM(Net_Sales_Amount) / SUM(Units_Sold)` |
| Discount rate | `100 * SUM(Discount_Amount) / SUM(Gross_Amount)` |

Reconciliation checks per load: `Source = Silver valid + Rejected`,
`Silver valid = Inserted + Updated + Deleted`, `Gold after = Gold before + Inserted − Deleted`.
Day 3 Fact_Sales is deliberately 3 rows short so the failure path can be demonstrated.

Period comparison: every KPI is compared with the immediately preceding window of equal length.
Monthly/weekly windows snap to bucket boundaries; an incomplete final bucket is drawn dashed.

## Connecting the real backend

1. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` (e.g. `https://xyz.execute-api.ap-south-1.amazonaws.com`).
2. Implement these endpoints on the backend (query Athena over the Gold layer there):

| Function | Endpoint | Query params |
|---|---|---|
| `getMeta()` | `GET /api/meta` | – |
| `getDimensions()` | `GET /api/dimensions` | – |
| `getOverviewMetrics()` | `GET /api/metrics/overview` | `range` |
| `getProductionMetrics()` | `GET /api/metrics/production` | `range, plantId, modelId` |
| `getQualityMetrics()` | `GET /api/metrics/quality` | `range, plantId, modelId` |
| `getSalesMetrics()` | `GET /api/metrics/sales` | `range, dealerId, modelId` |
| `getReconciliationMetrics()` | `GET /api/metrics/reconciliation` | – |
| `getNotifications()` | `GET /api/notifications` | – |

Each endpoint should return the same JSON shape the mock resolver returns in `services/api.js`.
With `VITE_API_BASE_URL` set, the service layer switches to `fetch()` automatically — no UI changes.

The frontend never talks to AWS directly and holds no credentials.
