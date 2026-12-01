// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The merge logic does not touch Firestore, so the Firebase backend is stubbed
// out rather than pulled into the test.
vi.mock('@/play/firebase', () => ({
  FIREBASE_PROJECT_ID: 'maani-apps',
  FIREBASE_TENANT_ID: 'fence-planner-py4om',
  FIRESTORE_DATABASE_ID: 'fence',
  isFirebaseConfigured: false,
  app: null,
  auth: null,
  db: null,
  functions: null,
}))

const {
  isValidOverride,
  loadLocalPriceBook,
  mergeOverrides,
  sameOverrides,
  saveLocalPriceBook,
} = await import('@/lib/priceBook')

describe('the price book on the device', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts empty', () => {
    expect(loadLocalPriceBook()).toEqual({})
  })

  it('keeps a price the user set', () => {
    saveLocalPriceBook({ 'wood.post.4x4': { low: 8, high: 11, updatedAt: 5 } })
    expect(loadLocalPriceBook()).toEqual({ 'wood.post.4x4': { low: 8, high: 11, updatedAt: 5 } })
  })

  it('ignores rubbish in storage', () => {
    localStorage.setItem('fpp.priceOverrides.v1', '{not json')
    expect(loadLocalPriceBook()).toEqual({})
    localStorage.setItem(
      'fpp.priceOverrides.v1',
      JSON.stringify({ 'wood.post.4x4': { low: 'eight', high: 11 } }),
    )
    expect(loadLocalPriceBook()).toEqual({})
  })

  it('drops a price with no numbers in it', () => {
    localStorage.setItem('fpp.priceOverrides.v1', JSON.stringify({ 'wood.post.4x4': {} }))
    expect(loadLocalPriceBook()).toEqual({})
  })
})

describe('merging two copies of the book', () => {
  it('keeps the newer price for each id', () => {
    const merged = mergeOverrides(
      { 'wood.post.4x4': { low: 8, high: 11, updatedAt: 100 } },
      { 'wood.post.4x4': { low: 9, high: 12, updatedAt: 200 } },
    )
    expect(merged['wood.post.4x4'].low).toBe(9)
  })

  it('keeps the device price when it is the newer one', () => {
    const merged = mergeOverrides(
      { 'wood.post.4x4': { low: 8, high: 11, updatedAt: 300 } },
      { 'wood.post.4x4': { low: 9, high: 12, updatedAt: 200 } },
    )
    expect(merged['wood.post.4x4'].low).toBe(8)
  })

  it('keeps a price that only exists on one side', () => {
    const merged = mergeOverrides(
      { 'wood.post.4x4': { low: 8, high: 11, updatedAt: 100 } },
      { 'board.1x6.pt': { low: 2, high: 3, updatedAt: 100 } },
    )
    expect(Object.keys(merged).sort()).toEqual(['board.1x6.pt', 'wood.post.4x4'])
  })

  it('says when two books are the same', () => {
    const book = { 'wood.post.4x4': { low: 8, high: 11, updatedAt: 100 } }
    expect(sameOverrides(book, { ...book })).toBe(true)
    expect(sameOverrides(book, {})).toBe(false)
    expect(sameOverrides(book, { 'wood.post.4x4': { low: 9, high: 11, updatedAt: 100 } })).toBe(
      false,
    )
  })
})

describe('checking a price', () => {
  it('accepts a sensible range', () => {
    expect(isValidOverride(0, 10)).toBe(true)
    expect(isValidOverride(8.5, 11.25)).toBe(true)
  })

  it('rejects a price that cannot be right', () => {
    expect(isValidOverride(-1, 10)).toBe(false)
    expect(isValidOverride(12, 10)).toBe(false)
    expect(isValidOverride(0, 0)).toBe(false)
    expect(isValidOverride(Number.NaN, 10)).toBe(false)
    expect(isValidOverride(0, Number.POSITIVE_INFINITY)).toBe(false)
  })
})
