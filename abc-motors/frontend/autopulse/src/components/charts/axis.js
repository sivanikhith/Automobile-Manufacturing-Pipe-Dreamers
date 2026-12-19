/** Tight, evenly stepped axis for values that live in a narrow band (e.g. FPY %) */
export function bandAxis(values, { include = [], step = 0.5, pad = 0.25 } = {}) {
  const all = [...values.filter(Number.isFinite), ...include]
  if (!all.length) return { domain: [0, 100], ticks: undefined }
  const lo = Math.floor((Math.min(...all) - pad) / step) * step
  const hi = Math.ceil((Math.max(...all) + pad) / step) * step
  const ticks = []
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(+v.toFixed(2))
  return { domain: [lo, hi], ticks }
}
