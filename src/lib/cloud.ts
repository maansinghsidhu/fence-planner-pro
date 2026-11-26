import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import { MOCK_VERIFICATION } from '@/lib/devFlags'

/**
 * Thin, typed wrappers around the Cloud Functions this app calls.
 *
 * Everything that talks to the server goes through here so the request and
 * response shapes live in one place.
 */

export interface PlayPurchaseInput {
  productId: string
  purchaseToken: string
}

export interface VerifyPurchaseResult {
  ok: boolean
  pro: boolean
  orderId: string | null
  /** True when the server has acknowledged the purchase with Google. */
  acknowledged: boolean
}

export interface RestorePurchasesResult {
  ok: boolean
  pro: boolean
  products: string[]
}

export interface SyncProfileResult {
  ok: boolean
}

const verifyPlayPurchaseFn = httpsCallable<PlayPurchaseInput, VerifyPurchaseResult>(
  functions,
  'verifyPlayPurchase',
)

const restorePlayPurchasesFn = httpsCallable<
  { purchases: PlayPurchaseInput[] },
  RestorePurchasesResult
>(functions, 'restorePlayPurchases')

const syncProfileFn = httpsCallable<Record<string, never>, SyncProfileResult>(
  functions,
  'syncProfile',
)

/**
 * Ask the server to check a purchase with Google Play.
 *
 * The server is the only thing that can grant Pro, so this call is the
 * point where a payment turns into an entitlement.
 */
export function verifyPlayPurchase(input: PlayPurchaseInput) {
  if (MOCK_VERIFICATION) {
    // The mocked server. It answers as though Google had confirmed the
    // purchase, so the whole flow can be walked through without a Play
    // account. A release build never takes this path.
    return Promise.resolve({
      data: { ok: true, pro: true, orderId: 'MOCK-ORDER', acknowledged: true },
    })
  }
  return verifyPlayPurchaseFn(input)
}

/**
 * Ask the server to check the purchases the device reports owning.
 */
export function restorePlayPurchases(purchases: PlayPurchaseInput[]) {
  if (MOCK_VERIFICATION) {
    return Promise.resolve({
      data: { ok: true, pro: true, products: [...new Set(purchases.map((p) => p.productId))] },
    })
  }
  return restorePlayPurchasesFn({ purchases })
}

/**
 * Create or refresh the caller's profile document.
 */
export function syncProfile() {
  return syncProfileFn({})
}
