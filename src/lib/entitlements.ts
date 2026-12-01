/**
 * What is unlocked.
 *
 * Everything is free in the default Pro preview so contractors get the full
 * workflow out of the box, while a runtime preview toggle on the Account
 * screen lets Free vs Pro gating be tested locally without Play Billing.
 */
export type TierPreview = 'pro' | 'free'

export interface Entitlements {
  tier: TierPreview
  /** The AI on the server: the advisor, and the photo measurement when the phone is not sure. */
  cloudAI: boolean
  /** Projects and the price book in the cloud. */
  sync: boolean
}

export const TIER_PREVIEW_STORAGE_KEY = 'fpp.tierPreview.v1'

export const ENTITLEMENTS_BY_TIER: Record<TierPreview, Entitlements> = {
  pro: {
    tier: 'pro',
    cloudAI: true,
    sync: true,
  },
  free: {
    tier: 'free',
    cloudAI: false,
    sync: false,
  },
}

/** Default entitlements matching the live all-free configuration. */
export const ENTITLEMENTS: Entitlements = ENTITLEMENTS_BY_TIER.pro

export function readStoredTierPreview(): TierPreview {
  try {
    if (typeof localStorage === 'undefined') return 'pro'
    return localStorage.getItem(TIER_PREVIEW_STORAGE_KEY) === 'free' ? 'free' : 'pro'
  } catch {
    return 'pro'
  }
}

export function writeStoredTierPreview(tier: TierPreview): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(TIER_PREVIEW_STORAGE_KEY, tier)
  } catch {
    /* storage can be unavailable in private mode - not fatal */
  }
}

export function entitlementsForTier(tier: TierPreview): Entitlements {
  return ENTITLEMENTS_BY_TIER[tier]
}
