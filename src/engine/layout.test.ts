import { describe, expect, it } from 'vitest'
import { resolveLayout, singleRunLayout } from './layout'
import type { LayoutInput } from './types'

const run = (layout: LayoutInput, maxSpacingFt = 8) => resolveLayout(layout, { maxSpacingFt })

describe('layout - open straight run', () => {
  it('places two end posts and the right number of line posts', () => {
    const { result } = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [] }],
      closedLoop: false,
    })
    // 100ft at 8ft on centre = 13 sections, 12 interior posts.
    expect(result.sections).toBe(13)
    expect(result.counts.line).toBe(12)
    expect(result.counts.end).toBe(2)
    expect(result.counts.corner).toBe(0)
    expect(result.counts.gate).toBe(0)
    expect(result.counts.total).toBe(14)
    expect(result.netFenceFt).toBeCloseTo(100, 9)
    expect(result.minSpacingFt).toBeCloseTo(100 / 13, 9)
  })

  it('divides a run into equal sections that never exceed the maximum', () => {
    const { result } = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [] }],
      closedLoop: false,
    })
    for (const span of result.spans) {
      expect(span.actualSpacingFt).toBeLessThanOrEqual(8 + 1e-9)
      expect(span.actualSpacingFt).toBeGreaterThan(0)
    }
  })

  it('handles a run shorter than the maximum spacing', () => {
    const { result } = run({
      segments: [{ id: 'a', lengthFt: 5, gates: [] }],
      closedLoop: false,
    })
    expect(result.sections).toBe(1)
    expect(result.counts.line).toBe(0)
    expect(result.counts.total).toBe(2)
  })

  it('handles an empty layout', () => {
    const { result, warnings } = run({ segments: [], closedLoop: false })
    expect(result.counts.total).toBe(0)
    expect(warnings.some((w) => w.code === 'no_segments')).toBe(true)
  })
})

describe('layout - corners', () => {
  it('adds one corner post between two runs', () => {
    const { result } = run({
      segments: [
        { id: 'a', lengthFt: 50, gates: [] },
        { id: 'b', lengthFt: 50, gates: [] },
      ],
      closedLoop: false,
    })
    expect(result.counts.corner).toBe(1)
    expect(result.counts.end).toBe(2)
    expect(result.totalRunFt).toBe(100)
    expect(result.netFenceFt).toBe(100)
  })

  it('splits the post budget across each run', () => {
    const { result } = run({
      segments: [
        { id: 'a', lengthFt: 50, gates: [] },
        { id: 'b', lengthFt: 50, gates: [] },
      ],
      closedLoop: false,
    })
    // 50ft at 8ft = 7 sections -> 6 interior posts per run.
    expect(result.counts.line).toBe(12)
    expect(result.counts.total).toBe(15)
  })

  it('closes a perimeter without end posts', () => {
    const { result } = run({
      segments: [
        { id: 'a', lengthFt: 50, gates: [] },
        { id: 'b', lengthFt: 50, gates: [] },
        { id: 'c', lengthFt: 50, gates: [] },
        { id: 'd', lengthFt: 50, gates: [] },
      ],
      closedLoop: true,
    })
    expect(result.counts.end).toBe(0)
    expect(result.counts.corner).toBe(4)
    expect(result.totalRunFt).toBe(200)
    expect(result.netFenceFt).toBe(200)
  })
})

describe('layout - gates', () => {
  it('adds two gate posts and removes the gate width from the fenceable run', () => {
    const { result } = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [{ id: 'g1', widthFt: 4, offsetFt: 48 }] }],
      closedLoop: false,
    })
    expect(result.counts.gate).toBe(2)
    expect(result.gateOpeningFt).toBe(4)
    expect(result.netFenceFt).toBeCloseTo(96, 9)
    expect(result.totalRunFt).toBe(100)
  })

  it('is position aware - the same gate in a different place gives a different post count', () => {
    const mid = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [{ id: 'g1', widthFt: 4, offsetFt: 48 }] }],
      closedLoop: false,
    }).result
    const nearEnd = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [{ id: 'g1', widthFt: 4, offsetFt: 92 }] }],
      closedLoop: false,
    }).result

    // The gate position changes how the remaining fence divides.
    expect(mid.counts.total).not.toBe(nearEnd.counts.total)
    expect(mid.netFenceFt).toBeCloseTo(nearEnd.netFenceFt, 9)
  })

  it('orders posts along the run', () => {
    const { result } = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [{ id: 'g1', widthFt: 4, offsetFt: 48 }] }],
      closedLoop: false,
    })
    const positions = result.points.map((p) => p.globalFt)
    const sorted = [...positions].sort((x, y) => x - y)
    expect(positions).toEqual(sorted)
  })

  it('never lays fence across a gate opening', () => {
    const { result } = run({
      segments: [{ id: 'a', lengthFt: 100, gates: [{ id: 'g1', widthFt: 4, offsetFt: 48 }] }],
      closedLoop: false,
    })
    const gateSpan = result.spans.find(
      (s) => s.fromPointId.startsWith('g1-near') && s.toPointId.startsWith('g1-far'),
    )
    expect(gateSpan).toBeDefined()
    expect(gateSpan!.sections).toBe(0)
    expect(gateSpan!.interiorPosts).toBe(0)
  })

  it('warns and clamps a gate that runs past the end of its run', () => {
    const { result, warnings } = run({
      segments: [{ id: 'a', lengthFt: 20, gates: [{ id: 'g1', widthFt: 4, offsetFt: 19 }] }],
      closedLoop: false,
    })
    expect(warnings.some((w) => w.code === 'gate_overrun')).toBe(true)
    expect(result.netFenceFt).toBeCloseTo(16, 9)
  })

  it('warns when two gates overlap', () => {
    const { warnings } = run({
      segments: [
        {
          id: 'a',
          lengthFt: 100,
          gates: [
            { id: 'g1', widthFt: 4, offsetFt: 40 },
            { id: 'g2', widthFt: 4, offsetFt: 42 },
          ],
        },
      ],
      closedLoop: false,
    })
    expect(warnings.some((w) => w.code === 'gate_overlap')).toBe(true)
  })
})

describe('layout - helpers', () => {
  it('builds a single run layout from a total length', () => {
    const layout = singleRunLayout(150, [{ widthFt: 4 }])
    expect(layout.segments).toHaveLength(1)
    expect(layout.segments[0].lengthFt).toBe(150)
    expect(layout.segments[0].gates).toHaveLength(1)
  })
})
