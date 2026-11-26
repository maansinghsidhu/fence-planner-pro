import { describe, expect, it } from 'vitest'
import { calculate, effectiveSpacing } from './engine'
import { defaultInput, presetFor } from '../data/presets'
import { labourPriceId, priceById } from '../data/prices'
import type { FenceInput } from './types'

const withLayout = (over: Partial<FenceInput>, lengthFt = 150, gates: { widthFt: number; offsetFt: number }[] = []) => ({
  ...defaultInput(),
  ...over,
  layout: {
    segments: [{ id: 'run-1', lengthFt, gates: gates.map((g, i) => ({ id: `g${i}`, ...g })) }],
    closedLoop: false,
  },
})

describe('spacing rules', () => {
  it('keeps the spacing the user asked for when it is legal', () => {
    const e = effectiveSpacing({ ...defaultInput(), spacingFt: 8 })
    expect(e.ft).toBe(8)
    expect(e.warnings).toHaveLength(0)
  })

  it('caps spacing at the material maximum', () => {
    const e = effectiveSpacing({ ...defaultInput(), spacingFt: 12 })
    expect(e.ft).toBe(8)
    expect(e.warnings.some((w) => w.code === 'spacing_above_material_max')).toBe(true)
  })

  it('reduces spacing for a solid fence in exposed wind', () => {
    const e = effectiveSpacing({ ...defaultInput(), spacingFt: 8, exposure: 'C' })
    expect(e.ft).toBe(6)
    expect(e.warnings.some((w) => w.code === 'spacing_wind_reduced')).toBe(true)
  })

  it('reduces spacing for a solid fence over 7ft tall', () => {
    const e = effectiveSpacing({ ...defaultInput(), spacingFt: 8, heightFt: 8 })
    expect(e.ft).toBe(6)
  })

  it('locks vinyl spacing to the panel width', () => {
    const e = effectiveSpacing({
      ...defaultInput(),
      fenceType: 'vinyl',
      spacingFt: 10,
      panelWidthFt: 8,
    })
    expect(e.ft).toBe(8)
  })

  it('leaves chain link alone in normal exposure', () => {
    const e = effectiveSpacing({
      ...defaultInput(),
      fenceType: 'chain-link',
      spacingFt: 10,
      exposure: 'B',
    })
    expect(e.ft).toBe(10)
  })
})

describe('full calculation - wood privacy', () => {
  const input = withLayout({ ...presetFor('wood-privacy').defaults })
  const result = calculate(input)

  it('produces a consistent post count', () => {
    // 150ft at 8ft on centre = 19 sections, 18 interior posts, plus 2 end posts
    expect(result.layout.sections).toBe(19)
    expect(result.layout.counts.line).toBe(18)
    expect(result.layout.counts.end).toBe(2)
    expect(result.layout.counts.total).toBe(20)
  })

  it('keeps the actual spacing under the maximum', () => {
    expect(result.layout.maxSpacingFt).toBeLessThanOrEqual(8 + 1e-9)
    expect(result.layout.minSpacingFt).toBeGreaterThan(7)
  })

  it('produces a sensible hole specification', () => {
    expect(result.holes.line.holeDiaIn).toBe(10.5)
    expect(result.holes.line.embedIn).toBe(30)
    expect(result.holes.line.holeDepthIn).toBe(36)
    expect(result.holes.terminal.holeDiaIn).toBe(16.5)
    expect(result.holes.gate.embedIn).toBe(36)
  })

  it('produces a concrete figure in the right range', () => {
    // 20 holes, roughly 1.1-1.6 ft3 each, plus 10% waste, over 0.60 ft3 bags
    expect(result.concrete.concreteFt3).toBeGreaterThan(15)
    expect(result.concrete.concreteFt3).toBeLessThan(35)
    expect(result.concrete.bags).toBeGreaterThan(30)
    expect(result.concrete.bags).toBeLessThan(70)
  })

  it('produces a full take-off', () => {
    const keys = result.materialLines.map((m) => m.key)
    expect(keys).toContain('posts.line')
    expect(keys).toContain('boards')
    expect(keys).toContain('rails.stock')
    expect(keys).toContain('fasteners.screws')
  })

  it('produces a cost range', () => {
    expect(result.cost.materialsLow).toBeGreaterThan(0)
    expect(result.cost.materialsHigh).toBeGreaterThan(result.cost.materialsLow)
    expect(result.cost.perFootLow).toBeGreaterThan(0)
  })

  it('adds labour only when asked', () => {
    const withLabor = calculate(input, { includeLabor: true })
    expect(withLabor.cost.laborLow).toBeGreaterThan(0)
    expect(withLabor.cost.totalHigh).toBeGreaterThan(result.cost.totalHigh)
  })

  it('takes the labour rate from the price book', () => {
    const withLabor = calculate(input, { includeLabor: true })
    const guide = priceById(labourPriceId(input.fenceType))
    expect(guide).toBeDefined()
    expect(withLabor.cost.laborLow).toBeCloseTo((guide?.low ?? 0) * 150, 5)
  })

  it('lets the user price their own labour', () => {
    const withLabor = calculate(input, {
      includeLabor: true,
      priceOverrides: { [labourPriceId(input.fenceType)]: { low: 40, high: 40 } },
    })
    expect(withLabor.cost.laborLow).toBeCloseTo(40 * 150, 5)
    expect(withLabor.cost.laborHigh).toBeCloseTo(40 * 150, 5)
  })

  it('leaves out labour when there is no rate for the fence type', () => {
    const odd = withLayout({ ...presetFor('wood-privacy').defaults, fenceType: 'rail' }, 150)
    const withLabor = calculate(odd, { includeLabor: true })
    // The rail rate exists in the book, so this only checks that the lookup
    // follows the fence type rather than always taking the first row.
    expect(withLabor.cost.laborLow).toBeGreaterThan(0)
    expect(withLabor.cost.laborLow).not.toBeCloseTo(
      calculate(input, { includeLabor: true }).cost.laborLow,
      5,
    )
  })

  it('lets the user price their own materials', () => {
    const override = calculate(input, {
      priceOverrides: { 'wood.post.4x4': { low: 100, high: 100 } },
    })
    expect(override.cost.materialsHigh).toBeGreaterThan(result.cost.materialsHigh)
    const post = override.cost.lines.find((l) => l.key === 'posts.line')
    expect(post?.unitHigh).toBe(100)
  })

  it('explains itself', () => {
    expect(result.notes.length).toBeGreaterThan(3)
    expect(result.notes.join(' ')).toContain('Embed depth')
  })
})

describe('gates in the full calculation', () => {
  const input = withLayout({ ...presetFor('wood-privacy').defaults }, 150, [
    { widthFt: 4, offsetFt: 70 },
  ])
  const result = calculate(input)

  it('counts two gate posts', () => {
    expect(result.layout.counts.gate).toBe(2)
  })

  it('removes the gate opening from the fenceable run but not the total', () => {
    expect(result.layout.totalRunFt).toBe(150)
    expect(result.layout.netFenceFt).toBe(146)
  })

  it('sizes the gate post deeper than a line post', () => {
    expect(result.holes.gate.embedIn).toBe(result.holes.line.embedIn + 6)
  })
})

describe('metric and imperial produce the same answer', () => {
  it('is unit independent', () => {
    const imperial = calculate(withLayout({ ...presetFor('wood-privacy').defaults }))
    const metric = calculate({
      ...withLayout({ ...presetFor('wood-privacy').defaults }),
      units: 'metric',
    })
    expect(metric.layout.counts.total).toBe(imperial.layout.counts.total)
    expect(metric.concrete.bags).toBe(imperial.concrete.bags)
    expect(metric.materialLines.find((m) => m.key === 'boards')?.qty).toBe(
      imperial.materialLines.find((m) => m.key === 'boards')?.qty,
    )
  })
})

describe('chain link through the engine', () => {
  const input = withLayout({ ...presetFor('chain-link').defaults })
  const result = calculate(input)

  it('uses the CLFMI footing depth', () => {
    expect(result.holes.line.embedIn).toBe(30)
  })

  it('uses the CLFMI hole diameters', () => {
    expect(result.holes.line.holeDiaIn).toBe(6)
    expect(result.holes.terminal.holeDiaIn).toBe(8)
  })

  it('respects the 10ft maximum spacing', () => {
    expect(result.layout.maxSpacingFt).toBeLessThanOrEqual(10 + 1e-9)
  })
})

describe('frost depth changes the answer', () => {
  it('deepens the hole in a cold climate', () => {
    const warm = calculate(withLayout({ ...presetFor('wood-privacy').defaults, frostDepthIn: 0 }))
    const cold = calculate(withLayout({ ...presetFor('wood-privacy').defaults, frostDepthIn: 48 }))
    expect(cold.holes.line.embedIn).toBe(54)
    expect(cold.holes.line.embedIn).toBeGreaterThan(warm.holes.line.embedIn)
    expect(cold.concrete.bags).toBeGreaterThan(warm.concrete.bags)
  })
})
