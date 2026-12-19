import { useEffect, useState } from 'react'

/**
 * Runs an async API call whenever `params` change.
 * Returns { data, loading, error }. Keeps the previous data visible
 * while refetching so charts don't flash empty on filter changes.
 */
export function useApi(fn, params = {}) {
  const key = JSON.stringify(params)
  const [state, setState] = useState({ data: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    fn(JSON.parse(key))
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState((s) => ({ ...s, loading: false, error })))
    return () => {
      cancelled = true
    }
  }, [fn, key])

  return state
}
