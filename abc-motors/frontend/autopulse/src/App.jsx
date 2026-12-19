import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { DashboardProvider } from './context/DashboardContext'
import DashboardLayout from './components/layout/DashboardLayout'
import Overview from './pages/Overview'
import Production from './pages/Production'
import Quality from './pages/Quality'
import Sales from './pages/Sales'
import Reconciliation from './pages/Reconciliation'

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white py-20 text-center">
      <p className="text-sm font-semibold text-slate-900">Page not found</p>
      <Link to="/" className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700">Back to Overview</Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <DashboardProvider>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route index element={<Overview />} />
            <Route path="production" element={<Production />} />
            <Route path="quality" element={<Quality />} />
            <Route path="sales" element={<Sales />} />
            <Route path="reconciliation" element={<Reconciliation />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </DashboardProvider>
    </BrowserRouter>
  )
}
