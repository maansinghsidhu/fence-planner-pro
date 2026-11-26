import { describe, expect, it } from 'vitest'
import { compareProjects, type Comparison } from '@/lib/compare'
import { defaultInput } from '@/data/presets'
import type { FenceInput } from '@/engine'

const withLayout = (over: Partial<FenceInput> = {}, lengthFt = 150): FenceInput => ({
  ...defaultInput(),
  ...over,
  layout: {
    segments: [{ id: 'run-1', lengthFt, gates: [] }],
    closedLoop: false,
  },
})

const row = (comparison: Comparison, key: string) => comparison.rows.find((r) => r.key === key)

describe('comparing projects', () => {
  it('points at the cheaper project', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'Short run', input: withLayout({}, 100) },
      { id: 'b', name: 'Long run', input: withLayout({}, 250) },
    ])

    expect(row(comparison, 'total')?.best).toBe(0)
  })

  it('points at the project with the most posts', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'Short run', input: withLayout({}, 100) },
      { id: 'b', name: 'Long run', input: withLayout({}, 250) },
    ])

    expect(row(comparison, 'posts')?.best).toBe(1)
  })

  it('points at the best value per foot', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'Cheap per foot', input: withLayout({ boardProfile: '1x4' }) },
      { id: 'b', name: 'Dear per foot', input: withLayout({ boardProfile: '2x6' }) },
    ])

    const perFoot = row(comparison, 'perFoot')?.best
    expect(perFoot).toBeDefined()
    const projects = comparison.projects
    const values = projects.map((p) => p.result.cost.perFootLow)
    expect(values[perFoot as number]).toBe(Math.min(...values))
  })

  it('does not point at a tie', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'One', input: withLayout({}, 100) },
      { id: 'b', name: 'Two', input: withLayout({}, 100) },
    ])

    expect(row(comparison, 'total')?.best).toBeUndefined()
  })

  it('says what differs', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'Tall', input: withLayout({ heightFt: 6 }) },
      { id: 'b', name: 'Short', input: withLayout({ heightFt: 4 }) },
    ])

    const height = comparison.differences.find((d) => d.startsWith('Height:'))
    expect(height).toBeDefined()
    expect(height).toContain('6.00 ft')
    expect(height).toContain('4.00 ft')
  })

  it('says nothing when the projects are worked out the same way', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'One', input: withLayout({}) },
      { id: 'b', name: 'Two', input: withLayout({}) },
    ])

    expect(comparison.differences).toEqual([])
  })

  it('catches a difference in the fence type', () => {
    const comparison = compareProjects([
      { id: 'a', name: 'Wood', input: withLayout({ fenceType: 'wood-privacy' }) },
      { id: 'b', name: 'Vinyl', input: withLayout({ fenceType: 'vinyl' }) },
    ])

    expect(comparison.differences.some((d) => d.startsWith('Fence type:'))).toBe(true)
  })

  it('catches a difference in the gate openings', () => {
    const withGate = withLayout({})
    withGate.layout.segments[0].gates = [{ id: 'g1', widthFt: 4, offsetFt: 40 }]

    const comparison = compareProjects([
      { id: 'a', name: 'With a gate', input: withGate },
      { id: 'b', name: 'Without', input: withLayout({}) },
    ])

    expect(comparison.differences.some((d) => d.startsWith('Gate openings:'))).toBe(true)
  })

  it('works the projects out again rather than reading a saved summary', () => {
    const candidate = { id: 'a', name: 'One', input: withLayout({}) }
    const plain = compareProjects([candidate])
    const withBook = compareProjects([candidate], {
      priceOverrides: { 'wood.post.4x4': { low: 100, high: 100 } },
    })

    expect(withBook.projects[0].result.cost.totalLow).toBeGreaterThan(
      plain.projects[0].result.cost.totalLow,
    )
  })

  it('has nothing to compare with one project', () => {
    const comparison = compareProjects([{ id: 'a', name: 'One', input: withLayout({}) }])

    expect(comparison.projects).toHaveLength(1)
    expect(comparison.differences).toEqual([])
  })
})
