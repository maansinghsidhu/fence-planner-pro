import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ENTITLEMENTS,
  TIER_PREVIEW_STORAGE_KEY,
  entitlementsForTier,
  readStoredTierPreview,
  writeStoredTierPreview,
} from './entitlements'

describe('entitlements', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
      removeItem: (k: string) => {
        store.delete(k)
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults to pro preview with cloud AI and sync unlocked', () => {
    expect(ENTITLEMENTS).toEqual({ tier: 'pro', cloudAI: true, sync: true })
    expect(readStoredTierPreview()).toBe('pro')
  })

  it('locks cloud AI and cloud sync in free preview while leaving local estimating open', () => {
    expect(entitlementsForTier('free')).toEqual({
      tier: 'free',
      cloudAI: false,
      sync: false,
    })
  })

  it('persists and reads the tier preview choice', () => {
    writeStoredTierPreview('free')
    expect(store.get(TIER_PREVIEW_STORAGE_KEY)).toBe('free')
    expect(readStoredTierPreview()).toBe('free')

    writeStoredTierPreview('pro')
    expect(readStoredTierPreview()).toBe('pro')
  })
})
