import { describe, expect, it } from 'vitest'
import { resolveLayout } from './layout'
import { computeMaterials, railPlan } from './materials'
import type { FenceInput } from './types'
import { defaultInput, presetFor } from '../data/presets'

function contextFor(over: Partial<FenceInput>, spacing = 8) {
  const input: FenceInput = { ...defaultInput(), ...over }
  const { result: layout } = resolveLayout(input.layout, { maxSpacingFt: spacing })
  const fenceableSpans = layout.spans.filter((s) => s.sections > 0).length
  return { input, layout, fenceableSpans }
}

const qty = (lines: { key: string; qty: number }[], key: string) =>
  lines.find((l) => l.key === key)?.qty

describe('wood take-off', () => {
  it('counts boards using the actual dressed width', () => {
    // 100ft of 1x6 (5.5in actual, butted) = 1200 / 5.5 = 218.18 -> 219 boards
    const { input, layout, fenceableSpans } = contextFor({
      ...presetFor('wood-privacy').defaults,
      layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
    })
    const lines = computeMaterials({ input, layout, fenceableSpans })
    // With a 10% waste allowance the buy is 241 boards.
    expect(qty(lines, 'boards')).toBe(241)
  })

  it('counts boards for a gapped picket fence', () => {
    // 100ft of 1x4 (3.5in) with a 1in gap = 1200 / 4.5 = 266.67 -> 267, +10% = 294
    const { input, layout, fenceableSpans } = contextFor({
      ...presetFor('wood-picket').defaults,
      boardProfile: '1x4',
      boardGapIn: 1,
      layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
    })
    const lines = computeMaterials({ input, layout, fenceableSpans })
    expect(qty(lines, 'boards')).toBe(294)
  })

  it('adds 50% more boards for shadowbox', () => {
    const base = contextFor({
      ...presetFor('wood-privacy').defaults,
      layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
    })
    const shadow = contextFor({
      ...presetFor('wood-privacy').defaults,
      woodStyle: 'shadowbox',
      layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
    })
    const baseQty = qty(computeMaterials(base), 'boards')!
    const shadowQty = qty(computeMaterials(shadow), 'boards')!
    expect(shadowQty).toBe(Math.ceil(baseQty * 1.5))
  })

  it('uses three rails per section on a 6ft fence', () => {
    const { input, layout, fenceableSpans } = contextFor({
      ...presetFor('wood-privacy').defaults,
      layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
    })
    const lines = computeMaterials({ input, layout, fenceableSpans })
    // 100ft at 8ft = 13 sections, 3 rails each = 39 rails
    expect(qty(lines, 'rails')).toBe(39)
    expect(qty(lines, 'rails.stock')).toBe(39)
  })

  it('scales the screw count with boards and rails', () => {
    const { input, layout, fenceableSpans } = contextFor({
      ...presetFor('wood-privacy').defaults,
      layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
    })
    const lines = computeMaterials({ input, layout, fenceableSpans })
    expect(qty(lines, 'fasteners.screws')).toBe(241 * 3 * 2)
  })

  it('counts gate hardware per opening', () => {
    const { input, layout, fenceableSpans } = contextFor({
      ...presetFor('wood-privacy').defaults,
      layout: {
        segments: [
          { id: 'a', lengthFt: 100, gates: [{ id: 'g1', widthFt: 4, offsetFt: 48 }] },
        ],
        closedLoop: false,
      },
    })
    const lines = computeMaterials({ input, layout, fenceableSpans })
    expect(qty(lines, 'hardware.gate')).toBe(1)
  })
})

describe('rail plan', () => {
  it('cuts a 6ft bay from 12ft stock', () => {
    const plan = railPlan(17, 6, 6)
    expect(plan.railsPerSection).toBe(3)
    expect(plan.totalRails).toBe(51)
    expect(plan.stockLengthFt).toBe(12)
    expect(plan.baysPerStick).toBe(2)
    // 51 rails of 6ft = 306ft, two bays per 12ft stick -> 26 sticks
    expect(plan.sticks).toBe(26)
  })

  it('uses two rails at 4ft and four rails above 6ft', () => {
    expect(railPlan(1, 4, 8).railsPerSection).toBe(2)
    expect(railPlan(1, 6, 8).railsPerSection).toBe(3)
    expect(railPlan(1, 8, 8).railsPerSection).toBe(4)
  })
})

describe('chain link take-off', () => {
  it('matches the CLFMI part counts for a 100ft run', () => {
    const { input, layout, fenceableSpans } = contextFor(
      {
        ...presetFor('chain-link').defaults,
        layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
      },
      10,
    )
    const lines = computeMaterials({ input, layout, fenceableSpans })
    expect(qty(lines, 'posts.line')).toBe(9)
    expect(qty(lines, 'posts.terminal')).toBe(2)
    // 100ft plus 5% splices over 50ft rolls = 3 rolls
    expect(qty(lines, 'fabric')).toBe(3)
    // 100ft of 21ft top rail = 5 sticks
    expect(qty(lines, 'rail.top')).toBe(5)
    // 100ft of 7ga wire sold in 170ft coils = 1 coil
    expect(qty(lines, 'wire.bottom')).toBe(1)
    // 5 ties per line post plus 1 per 24in of rail
    expect(qty(lines, 'ties')).toBe(5 * 9 + 50)
  })

  it('adds tension bars and bands per fabric end', () => {
    const { input, layout, fenceableSpans } = contextFor(
      {
        ...presetFor('chain-link').defaults,
        layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
      },
      10,
    )
    const lines = computeMaterials({ input, layout, fenceableSpans })
    expect(qty(lines, 'tension.bars')).toBe(2)
    expect(qty(lines, 'tension.bands')).toBe(5 * 2)
  })
})

describe('vinyl take-off', () => {
  it('counts panels and posts for a 150ft run', () => {
    const { input, layout, fenceableSpans } = contextFor(
      {
        ...presetFor('vinyl').defaults,
        layout: { segments: [{ id: 'a', lengthFt: 150, gates: [] }], closedLoop: false },
      },
      8,
    )
    const lines = computeMaterials({ input, layout, fenceableSpans })
    // 150ft of 8ft panels = 19 panels, and panels + 1 = 20 posts
    expect(qty(lines, 'panels')).toBe(19)
    expect(qty(lines, 'posts.line')).toBe(18)
    expect(qty(lines, 'posts.terminal')).toBe(2)
    expect(qty(lines, 'caps')).toBe(20)
  })
})

describe('rail fence take-off', () => {
  it('counts three rails per bay', () => {
    const { input, layout, fenceableSpans } = contextFor(
      {
        ...presetFor('rail').defaults,
        layout: { segments: [{ id: 'a', lengthFt: 100, gates: [] }], closedLoop: false },
      },
      8,
    )
    const lines = computeMaterials({ input, layout, fenceableSpans })
    // 100ft at 8ft = 13 bays, 3 rails each = 39 rails
    expect(qty(lines, 'rails')).toBe(39)
    expect(qty(lines, 'posts.line')).toBe(12)
    expect(qty(lines, 'posts.terminal')).toBe(2)
  })
})
