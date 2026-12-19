import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getDimensions, getMeta } from '../services/api'

const DashboardContext = createContext(null)

export function DashboardProvider({ children }) {
  const [rangeId, setRangeId] = useState('12m')
  const [meta, setMeta] = useState(null)
  const [dimensions, setDimensions] = useState({ plants: [], vehicles: [], dealers: [] })

  useEffect(() => {
    getMeta().then(setMeta)
    getDimensions().then(setDimensions)
  }, [])

  const value = useMemo(() => ({ rangeId, setRangeId, meta, dimensions }), [rangeId, meta, dimensions])
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDashboard() {
  const ctx = useContext(DashboardContext)
  if (!ctx) throw new Error('useDashboard must be used inside DashboardProvider')
  return ctx
}
