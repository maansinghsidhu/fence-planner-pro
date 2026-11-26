import { calculate, formatLength, formatMoney, formatVolume } from '@/engine'
import type { EngineOptions, FenceInput, FenceResult } from '@/engine'
import { FENCE_PRESETS } from '@/data/presets'

/**
 * Comparing projects side by side.
 *
 * The comparison is a fresh calculation, not the summary that was saved with
 * the project. A project saved months ago was priced with the price guide of
 * the day and the rules of the day, and the user wants to know what it
 * costs now, with their own prices.
 */

/** One project taking part in a comparison. */
export interface CompareCandidate {
  id: string
  name: string
  input: FenceInput
  /** True for the job on the calculator screen rather than a saved project. */
  onScreen?: boolean
}

export interface ComparedProject extends CompareCandidate {
  result: FenceResult
}

/** One line of the comparison table. */
export interface ComparisonRow {
  key: string
  label: string
  /** One value per project, already formatted for the reader. */
  values: string[]
  /** The index of the value worth pointing at, if any. */
  best?: number
}

export interface Comparison {
  projects: ComparedProject[]
  rows: ComparisonRow[]
  /** The inputs that are not the same across the projects, in words. */
  differences: string[]
}

const FENCE_TYPE_LABELS = new Map(FENCE_PRESETS.map((p) => [p.id, p.label]))

const EXPOSURE_LABELS: Record<string, string> = {
  B: 'B - sheltered',
  C: 'C - typical',
  D: 'D - exposed',
}

const SOIL_LABELS: Record<string, string> = {
  firm: 'firm soil',
  loose: 'loose soil',
  sandy: 'sandy soil',
}

const CONCRETE_LABELS: Record<string, string> = {
  full: 'full concrete',
  hybrid: 'hybrid footing',
  gravel: 'gravel only',
}

/** Which value of a metric is worth pointing at. */
type Best = 'lowest' | 'highest'

interface Metric {
  key: string
  label: string
  /** Set when one of the values is better than the others. */
  best?: Best
  /** The number the comparison sorts on. */
  value: (result: FenceResult) => number
  /** How the value reads to the customer. */
  format: (value: number, result: FenceResult) => string
}

const METRICS: Metric[] = [
  {
    key: 'run',
    label: 'Total run',
    value: (r) => r.layout.totalRunFt,
    format: (v, r) => formatLength(v, r.input.units),
  },
  {
    key: 'fenceType',
    label: 'Fence type',
    value: () => 0,
    format: (_v, r) => FENCE_TYPE_LABELS.get(r.input.fenceType) ?? r.input.fenceType,
  },
  {
    key: 'height',
    label: 'Height',
    value: (r) => r.input.heightFt,
    format: (v, r) => formatLength(v, r.input.units),
  },
  {
    key: 'spacing',
    label: 'Post spacing',
    value: (r) => r.input.spacingFt,
    format: (v, r) => formatLength(v, r.input.units),
  },
  {
    key: 'posts',
    label: 'Posts',
    best: 'highest',
    value: (r) => r.layout.counts.total,
    format: (v) => String(v),
  },
  {
    key: 'sections',
    label: 'Fence sections',
    value: (r) => r.layout.sections,
    format: (v) => String(v),
  },
  {
    key: 'gates',
    label: 'Gate openings',
    value: (r) => r.layout.gateOpeningFt,
    format: (v, r) => (v > 0 ? formatLength(v, r.input.units) : 'none'),
  },
  {
    key: 'bags',
    label: 'Concrete',
    value: (r) => r.concrete.bags,
    format: (v, r) => `${v} bags of ${r.concrete.bagLb}lb`,
  },
  {
    key: 'concreteVolume',
    label: 'Concrete volume',
    value: (r) => r.concrete.concreteFt3,
    format: (v, r) => formatVolume(v, r.input.units, { decimals: 1 }),
  },
  {
    key: 'materials',
    label: 'Materials',
    value: (r) => r.cost.materialsLow,
    format: (v, r) => `${formatMoney(v)} to ${formatMoney(r.cost.materialsHigh)}`,
  },
  {
    key: 'labour',
    label: 'Installed labour',
    value: (r) => r.cost.laborLow,
    format: (v, r) =>
      v > 0 ? `${formatMoney(v)} to ${formatMoney(r.cost.laborHigh)}` : 'not included',
  },
  {
    key: 'total',
    label: 'Total',
    best: 'lowest',
    value: (r) => r.cost.totalLow,
    format: (v, r) => `${formatMoney(v)} to ${formatMoney(r.cost.totalHigh)}`,
  },
  {
    key: 'perFoot',
    label: 'Per linear foot',
    best: 'lowest',
    value: (r) => r.cost.perFootLow,
    format: (v, r) => `${formatMoney(v)} to ${formatMoney(r.cost.perFootHigh)}`,
  },
]

/** The inputs that are worth pointing out when they are not the same. */
interface Attribute {
  label: string
  value: (input: FenceInput) => string
}

function countGates(input: FenceInput): number {
  return input.layout.segments.reduce((n, s) => n + s.gates.length, 0)
}

const ATTRIBUTES: Attribute[] = [
  {
    label: 'Fence type',
    value: (i) => FENCE_TYPE_LABELS.get(i.fenceType) ?? i.fenceType,
  },
  { label: 'Height', value: (i) => formatLength(i.heightFt, i.units) },
  { label: 'Post spacing', value: (i) => formatLength(i.spacingFt, i.units) },
  { label: 'Runs', value: (i) => String(i.layout.segments.length) },
  { label: 'Gate openings', value: (i) => String(countGates(i)) },
  { label: 'Waste allowance', value: (i) => `${Math.round(i.wasteFraction * 100)}%` },
  { label: 'Wind exposure', value: (i) => EXPOSURE_LABELS[i.exposure] ?? i.exposure },
  { label: 'Soil', value: (i) => SOIL_LABELS[i.soil] ?? i.soil },
  { label: 'Concrete footing', value: (i) => CONCRETE_LABELS[i.concreteMethod] ?? i.concreteMethod },
  { label: 'Bag size', value: (i) => `${i.concreteBagLb}lb` },
  { label: 'Line post', value: (i) => i.woodPostSize },
  { label: 'Closed loop', value: (i) => (i.layout.closedLoop ? 'yes' : 'no') },
]

/**
 * The index of the value worth pointing at, if one of them is better.
 *
 * A tie is not worth pointing at, because the reader would have to work out
 * which one is meant.
 */
function bestIndex(values: number[], best: Best | undefined): number | undefined {
  if (!best || values.length < 2) return undefined
  let index = 0
  for (let i = 1; i < values.length; i++) {
    if (best === 'lowest' ? values[i] < values[index] : values[i] > values[index]) {
      index = i
    }
  }
  const winner = values[index]
  const tied = values.filter((v) => v === winner).length > 1
  return tied ? undefined : index
}

/**
 * Compare projects.
 *
 * Every project is calculated again with the options in force now, so the
 * comparison reflects the user's own prices rather than the prices of the
 * day the project was saved.
 */
export function compareProjects(
  candidates: CompareCandidate[],
  options: EngineOptions = {},
): Comparison {
  const projects: ComparedProject[] = candidates.map((candidate) => ({
    ...candidate,
    result: calculate(candidate.input, options),
  }))

  const rows: ComparisonRow[] = METRICS.map((metric) => {
    const values = projects.map((p) => metric.value(p.result))
    return {
      key: metric.key,
      label: metric.label,
      values: projects.map((p, i) => metric.format(values[i], p.result)),
      best: bestIndex(values, metric.best),
    }
  })

  const differences: string[] = []
  for (const attribute of ATTRIBUTES) {
    const values = projects.map((p) => attribute.value(p.input))
    if (values.every((v) => v === values[0])) continue
    differences.push(`${attribute.label}: ${values.join(' vs ')}`)
  }

  return { projects, rows, differences }
}
