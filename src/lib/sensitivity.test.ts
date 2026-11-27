import { describe, expect, it } from 'vitest'
import { sensitivityTables } from '@/lib/sensitivity'
import { defaultInput } from '@/data/presets'

const input = defaultInput()

describe('what if', () => {
  const tables = sensitivityTables(input, {})

  it('offers the tables that matter', () => {
    expect(tables.map((t) => t.key)).toEqual(['spacing', 'height', 'labour'])
  })

  it('shows what each spacing costs', () => {
    const spacing = tables.find((t) => t.key === 'spacing')
    expect(spacing?.rows.length).toBeGreaterThan(2)

    // Tighter spacing means more posts.
    const posts = spacing!.rows.map((r) => r.posts)
    for (let i = 1; i < posts.length; i++) {
      expect(posts[i]).toBeLessThanOrEqual(posts[i - 1])
    }
  })

  it('marks the row that matches the estimate on screen', () => {
    const spacing = tables.find((t) => t.key === 'spacing')
    expect(spacing?.rows[spacing!.current].label).toBe(`${input.spacingFt} ft`)
  })

  it('adds the labour when it is switched on', () => {
    const without = sensitivityTables(input, { includeLabor: false }).find(
      (t) => t.key === 'labour',
    )
    const with_ = sensitivityTables(input, { includeLabor: true }).find((t) => t.key === 'labour')

    // The materials row is the same either way. The labour row is more.
    expect(without?.rows[0].totalLow).toBe(with_?.rows[0].totalLow)
    expect(with_?.rows[1].totalLow ?? 0).toBeGreaterThan(with_?.rows[0].totalLow ?? 0)
    expect(with_?.current).toBe(1)
    expect(without?.current).toBe(0)
  })
})
