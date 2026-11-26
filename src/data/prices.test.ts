import { describe, expect, it } from 'vitest'
import { PRICE_BOOK, PRICE_GROUPS, labourPriceId, priceById } from './prices'
import type { FenceType } from '../engine/types'

const FENCE_TYPES: FenceType[] = ['wood-privacy', 'wood-picket', 'chain-link', 'vinyl', 'rail']

describe('the price book', () => {
  it('gives every price a group it can be filed under', () => {
    const groups: readonly string[] = PRICE_GROUPS
    for (const entry of PRICE_BOOK) {
      expect(groups).toContain(entry.group)
    }
  })

  it('puts every price in a group that exists', () => {
    const groups = new Set<string>(PRICE_GROUPS)
    for (const entry of PRICE_BOOK) {
      expect(groups.has(entry.group)).toBe(true)
    }
  })

  it('uses a different id for every price', () => {
    const ids = PRICE_BOOK.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every price a label, a unit and a range that makes sense', () => {
    for (const entry of PRICE_BOOK) {
      expect(entry.label.length).toBeGreaterThan(0)
      expect(entry.unit.length).toBeGreaterThan(0)
      expect(entry.low).toBeGreaterThan(0)
      expect(entry.high).toBeGreaterThanOrEqual(entry.low)
      expect(entry.source.length).toBeGreaterThan(0)
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('has a labour rate for every fence type', () => {
    for (const type of FENCE_TYPES) {
      const entry = priceById(labourPriceId(type))
      expect(entry).toBeDefined()
      expect(entry?.group).toBe('Labour')
      expect(entry?.unit).toBe('ft')
      expect(entry?.estimated).toBe(true)
    }
  })
})
