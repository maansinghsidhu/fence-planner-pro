import { describe, expect, it } from 'vitest'
import { computeConcrete, holeVolumes } from './concrete'
import type { HoleSpec } from './types'

/** A 4x4 post in a 10in hole, 30in deep, with a 6in gravel base. */
const lineHole: HoleSpec = {
  role: 'line',
  postLabel: '4x4',
  postWidthIn: 3.5,
  postRound: false,
  holeDiaIn: 10,
  embedIn: 24,
  gravelIn: 6,
  holeDepthIn: 30,
  postLengthFt: 8,
  concreteFt3: 0,
  bagsForThisHole: 0,
}

const gateHole: HoleSpec = {
  ...lineHole,
  role: 'gate',
  postLabel: '6x6',
  postWidthIn: 5.5,
  holeDiaIn: 16.5,
  embedIn: 30,
  holeDepthIn: 36,
}

describe('hole geometry', () => {
  it('computes the gross hole volume geometrically', () => {
    // pi * 5^2 * 30 = 2356.19 in3 = 1.3637 ft3
    const v = holeVolumes(lineHole, 'full')
    expect(v.grossFt3).toBeCloseTo(1.3637, 3)
  })

  it('computes the gravel volume', () => {
    // pi * 5^2 * 6 = 471.24 in3 = 0.2727 ft3
    const v = holeVolumes(lineHole, 'full')
    expect(v.gravelFt3).toBeCloseTo(0.2727, 3)
  })

  it('deducts the post volume from the concrete', () => {
    // 3.5 x 3.5 x 24 = 294 in3 = 0.1701 ft3
    const v = holeVolumes(lineHole, 'full')
    expect(v.concreteFt3).toBeCloseTo(0.9208, 3)
  })

  it('fills only the top third in hybrid mode', () => {
    const full = holeVolumes(lineHole, 'full')
    const hybrid = holeVolumes(lineHole, 'hybrid')
    expect(hybrid.concreteFt3).toBeLessThan(full.concreteFt3)
    expect(hybrid.concreteFt3).toBeGreaterThan(0)
    // Roughly a third of the fill depth, so about a third of the concrete.
    expect(hybrid.concreteFt3 / full.concreteFt3).toBeGreaterThan(0.25)
    expect(hybrid.concreteFt3 / full.concreteFt3).toBeLessThan(0.4)
  })

  it('uses no concrete in gravel mode', () => {
    const v = holeVolumes(lineHole, 'gravel')
    expect(v.concreteFt3).toBe(0)
    expect(v.gravelFt3).toBeGreaterThan(0)
  })
})

describe('concrete totals', () => {
  const holes = { line: lineHole, terminal: lineHole, gate: gateHole }

  it('pools the bags across every hole', () => {
    const c = computeConcrete(holes, { line: 12, terminal: 2, gate: 2 }, {
      method: 'full',
      bagLb: 80,
      wasteFraction: 0.1,
    })
    // 14 line/terminal holes at 0.9207 ft3 plus 2 gate holes at 3.1871 ft3
    expect(c.concreteFt3).toBeCloseTo(19.2638, 3)
    expect(c.concreteWithWasteFt3).toBeCloseTo(21.1902, 3)
    // 21.19 ft3 over 0.60 ft3 bags = 35.3 -> 36 bags
    expect(c.bags).toBe(36)
  })

  it('reports zero bags when the method is gravel', () => {
    const c = computeConcrete(holes, { line: 12, terminal: 2, gate: 2 }, {
      method: 'gravel',
      bagLb: 80,
      wasteFraction: 0.1,
    })
    expect(c.bags).toBe(0)
    expect(c.concreteFt3).toBe(0)
  })

  it('scales with the number of posts', () => {
    const few = computeConcrete(holes, { line: 5, terminal: 0, gate: 0 }, {
      method: 'full',
      bagLb: 80,
      wasteFraction: 0.1,
    })
    const many = computeConcrete(holes, { line: 10, terminal: 0, gate: 0 }, {
      method: 'full',
      bagLb: 80,
      wasteFraction: 0.1,
    })
    expect(many.bags).toBeGreaterThan(few.bags)
    expect(many.concreteFt3).toBeCloseTo(few.concreteFt3 * 2, 6)
  })

  it('buys more bags with the larger bag size', () => {
    const small = computeConcrete(holes, { line: 12, terminal: 2, gate: 2 }, {
      method: 'full',
      bagLb: 40,
      wasteFraction: 0.1,
    })
    const large = computeConcrete(holes, { line: 12, terminal: 2, gate: 2 }, {
      method: 'full',
      bagLb: 80,
      wasteFraction: 0.1,
    })
    expect(small.bags).toBeGreaterThan(large.bags)
  })

  it('averages the concrete per hole', () => {
    const c = computeConcrete(holes, { line: 4, terminal: 0, gate: 0 }, {
      method: 'full',
      bagLb: 80,
      wasteFraction: 0.1,
    })
    expect(c.perHoleFt3).toBeCloseTo(c.concreteFt3 / 4, 9)
  })
})
