/* Validated categorical order (CVD-safe adjacent pairs). Assign in order; never cycle. */
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']

/* Colour follows the entity, not its rank — filters never repaint survivors */
export const MODEL_COLORS = {
  'VH-AUR': SERIES[0],
  'VH-VTX': SERIES[1],
  'VH-NMB': SERIES[2],
  'VH-TTN': SERIES[3],
  'VH-VLT': SERIES[4],
}

/* Reserved status colours — always shipped with a text label */
export const STATUS_COLORS = {
  Critical: '#dc2626',
  Major: '#f59e0b',
  Minor: '#94a3b8',
}

export const AXIS = { stroke: '#e2e8f0', tick: { fill: '#64748b', fontSize: 11 } }
export const GRID = { stroke: '#eef2f6', strokeDasharray: '0' }
export const PRIMARY = SERIES[0]
