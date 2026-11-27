import { calculate, type EngineOptions, type FenceInput } from '@/engine'

/**
 * What if.
 *
 * The engine is fast, so the answer to "what if I used 7ft spacing instead"
 * is another calculation rather than a guess. No model, no cost, no waiting.
 */

/** One row of a table. */
export interface SensitivityRow {
  /** What the row is, e.g. "7 ft". */
  label: string
  posts: number
  bags: number
  totalLow: number
  totalHigh: number
  perFootLow: number
  perFootHigh: number
}

export interface SensitivityTable {
  /** What is being changed. */
  key: string
  label: string
  rows: SensitivityRow[]
  /** Which row matches the estimate on screen. */
  current: number
}

/** The spacings worth trying, in feet. */
const SPACINGS = [6, 7, 8, 10]

/** The heights worth trying, in feet. */
const HEIGHTS = [4, 5, 6, 8]

function row(label: string, input: FenceInput, options: EngineOptions): SensitivityRow {
  const result = calculate(input, options)
  return {
    label,
    posts: result.layout.counts.total,
    bags: result.concrete.bags,
    totalLow: result.cost.totalLow,
    totalHigh: result.cost.totalHigh,
    perFootLow: result.cost.perFootLow,
    perFootHigh: result.cost.perFootHigh,
  }
}

/**
 * The tables for the estimate on screen.
 */
export function sensitivityTables(input: FenceInput, options: EngineOptions): SensitivityTable[] {
  const tables: SensitivityTable[] = []

  const spacingRows = SPACINGS.map((ft) => row(`${ft} ft`, { ...input, spacingFt: ft }, options))
  tables.push({
    key: 'spacing',
    label: 'Post spacing',
    rows: spacingRows,
    current: Math.max(
      0,
      SPACINGS.findIndex((ft) => Math.abs(ft - input.spacingFt) < 0.01),
    ),
  })

  const heightRows = HEIGHTS.map((ft) => row(`${ft} ft`, { ...input, heightFt: ft }, options))
  tables.push({
    key: 'height',
    label: 'Fence height',
    rows: heightRows,
    current: Math.max(
      0,
      HEIGHTS.findIndex((ft) => Math.abs(ft - input.heightFt) < 0.01),
    ),
  })

  const labourRows = [
    row('Materials only', input, { ...options, includeLabor: false }),
    row('With labour', input, { ...options, includeLabor: true }),
  ]
  tables.push({
    key: 'labour',
    label: 'Installed labour',
    rows: labourRows,
    current: options.includeLabor ? 1 : 0,
  })

  return tables
}
