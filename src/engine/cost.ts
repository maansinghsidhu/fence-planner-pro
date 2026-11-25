import { priceById, priceForBag } from '../data/prices'
import type { ConcreteSpec, CostLine, CostSummary, FenceInput, MaterialLine } from './types'

/**
 * Map a material line to a price book entry.
 * Returns undefined when the line is informational or has no price.
 */
export function priceIdFor(key: string, input: FenceInput): string | undefined {
  switch (input.fenceType) {
    case 'wood-privacy':
    case 'wood-picket':
      switch (key) {
        case 'posts.line':
          return input.woodPostSize === '4x4' ? 'wood.post.4x4' : 'wood.post.6x6'
        case 'posts.terminal':
        case 'posts.gate':
          return input.woodTerminalPostSize === '4x4' ? 'wood.post.4x4' : 'wood.post.6x6'
        case 'boards':
          switch (input.boardProfile) {
            case '1x4':
              return 'board.1x4.pt'
            case '5/8x8':
              return 'board.5-8x8.cedar'
            case '2x6':
              return 'board.2x6.pt'
            default:
              return 'board.1x6.pt'
          }
        case 'rails.stock':
          return 'rail.2x4.8'
        case 'fasteners.screws':
          return 'screw'
        case 'hardware.gate':
          return 'gate.kit.wood'
        default:
          return undefined
      }

    case 'chain-link':
      switch (key) {
        case 'posts.line':
          return 'chain.post.line'
        case 'posts.terminal':
        case 'posts.gate':
          return 'chain.post.terminal'
        case 'fabric':
          if (input.chainCoating === 'vinyl') return 'chain.fabric.6.coated'
          return input.fabricHeightFt <= 4 ? 'chain.fabric.4' : 'chain.fabric.6'
        case 'rail.top':
          return 'chain.rail.top'
        case 'wire.bottom':
          return 'chain.wire.bottom'
        case 'ties':
          return 'chain.tie'
        case 'tension.bars':
          return 'chain.tension.bar'
        case 'tension.bands':
          return 'chain.tension.band'
        case 'rail.ends':
          return 'chain.rail.cup'
        case 'slats':
          return 'chain.slats'
        case 'hardware.gate':
          return 'gate.kit.chain'
        default:
          return undefined
      }

    case 'vinyl':
      switch (key) {
        case 'posts.line':
        case 'posts.terminal':
          return 'vinyl.post'
        case 'posts.gate':
          return 'vinyl.post.gate'
        case 'panels':
          switch (input.panelStyle) {
            case 'semi-privacy':
              return 'vinyl.panel.semi'
            case 'picket':
              return 'vinyl.panel.picket'
            default:
              return 'vinyl.panel.privacy'
          }
        case 'caps':
          return 'vinyl.cap'
        case 'hardware.gate':
          return 'gate.kit.vinyl'
        default:
          return undefined
      }

    case 'rail':
      switch (key) {
        case 'posts.line':
          return 'rail.post'
        case 'posts.terminal':
        case 'posts.gate':
          return 'rail.post.end'
        case 'rails':
          return 'rail.rail'
        case 'mesh':
          return input.meshRoll === 'welded-2x4' ? 'rail.mesh.welded' : 'rail.mesh.hex'
        default:
          return undefined
      }
  }
}

/** Installed price per linear foot, materials plus labour. */
export const LABOR_RATES: Record<string, { low: number; high: number; note: string }> = {
  'wood-privacy': { low: 22, high: 45, note: '6ft privacy fence, posts set in concrete' },
  'wood-picket': { low: 18, high: 35, note: '4ft picket fence' },
  'chain-link': { low: 12, high: 25, note: '6ft chain link, fabric and hardware' },
  vinyl: { low: 28, high: 55, note: '6ft vinyl privacy panel' },
  rail: { low: 14, high: 28, note: '3-rail split rail, tamped posts' },
}

export interface CostOptions {
  input: FenceInput
  materials: MaterialLine[]
  concrete: ConcreteSpec
  /** Include installed labour in the totals. */
  includeLabor: boolean
  /** Pro users can override any price. */
  overrides?: Record<string, { low: number; high: number }>
}

/**
 * Roll the take-off up into a cost range.
 * Ranges rather than point estimates, because every price in the book is a
 * low-high band and because the final number depends on where you shop.
 */
export function computeCost(options: CostOptions): CostSummary {
  const { input, materials, concrete, includeLabor } = options
  const overrides = options.overrides ?? {}
  const lines: CostLine[] = []

  for (const m of materials) {
    if (m.informational) continue
    const id = priceIdFor(m.key, input)
    if (!id) continue
    const entry = priceById(id)
    if (!entry) continue
    const override = overrides[id]
    const unitLow = override ? override.low : entry.low
    const unitHigh = override ? override.high : entry.high
    lines.push({
      key: m.key,
      label: m.label,
      qty: m.qty,
      unit: m.unit,
      unitLow,
      unitHigh,
      totalLow: m.qty * unitLow,
      totalHigh: m.qty * unitHigh,
      estimated: override ? false : entry.estimated,
    })
  }

  // Concrete bags.
  if (concrete.bags > 0) {
    const entry = priceForBag(concrete.bagLb)
    if (entry) {
      const override = overrides[entry.id]
      const unitLow = override ? override.low : entry.low
      const unitHigh = override ? override.high : entry.high
      lines.push({
        key: 'concrete.bags',
        label: `${concrete.bagLb}lb concrete bags`,
        qty: concrete.bags,
        unit: 'bags',
        unitLow,
        unitHigh,
        totalLow: concrete.bags * unitLow,
        totalHigh: concrete.bags * unitHigh,
        estimated: override ? false : entry.estimated,
      })
    }
  }

  const materialsLow = lines.reduce((s, l) => s + l.totalLow, 0)
  const materialsHigh = lines.reduce((s, l) => s + l.totalHigh, 0)

  let laborLow = 0
  let laborHigh = 0
  if (includeLabor) {
    const rate = LABOR_RATES[input.fenceType]
    const feet = Math.max(input.layout.segments.reduce((s, x) => s + x.lengthFt, 0), 0)
    laborLow = rate.low * feet
    laborHigh = rate.high * feet
  }

  return {
    lines,
    materialsLow,
    materialsHigh,
    laborLow,
    laborHigh,
    totalLow: materialsLow + laborLow,
    totalHigh: materialsHigh + laborHigh,
    perFootLow: 0,
    perFootHigh: 0,
  }
}
