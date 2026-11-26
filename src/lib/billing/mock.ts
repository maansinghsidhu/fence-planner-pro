import type {
  BillingProduct,
  BillingRestoredPurchase,
  BillingService,
} from './types'

/**
 * A billing service that is not Google Play.
 *
 * It exists so the purchase flow can be built, demonstrated and tested
 * without a Play account, a published product, or a phone. It fakes
 * **Google Play**, never the entitlement: the server still checks every
 * purchase with Google, so a build with the mock in it cannot grant Pro.
 */

/** What a purchase does. */
export type MockOutcome = 'success' | 'cancelled' | 'failed'

export interface MockBillingState {
  outcome: MockOutcome
  /** How long the service takes, so the waiting states can be seen. */
  delayMs: number
  /** The product the mock sells. */
  product: BillingProduct
}

/**
 * The state the developer panel changes.
 *
 * It is mutable on purpose: the panel flips the outcome so every branch of
 * the purchase flow can be walked through without a rebuild.
 */
export const mockState: MockBillingState = {
  outcome: 'success',
  delayMs: 600,
  product: {
    productId: 'pro_lifetime',
    title: 'Fence Planner Pro',
    description: 'One time purchase, no subscription.',
    price: '$24.99',
    currency: 'USD',
  },
}

let counter = 0

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const mockBilling: BillingService = {
  async connect() {
    await wait(Math.min(mockState.delayMs, 300))
    return true
  },

  async queryProducts(productIds) {
    await wait(mockState.delayMs)
    return productIds.includes(mockState.product.productId) ? [mockState.product] : []
  },

  async purchase(productId) {
    await wait(mockState.delayMs)

    if (mockState.outcome === 'cancelled') {
      throw new Error('Purchase cancelled.')
    }
    if (mockState.outcome === 'failed') {
      throw new Error('The purchase could not be started.')
    }

    counter += 1
    return {
      purchaseToken: `mock-token-${counter}`,
      productId,
      orderId: `MOCK-ORDER-${counter}`,
      acknowledged: false,
    }
  },

  async acknowledge() {
    await wait(200)
    return true
  },

  async restore(productIds) {
    await wait(mockState.delayMs)
    if (mockState.outcome !== 'success') return []
    if (!productIds.includes(mockState.product.productId)) return []
    const restored: BillingRestoredPurchase[] = [
      {
        productId: mockState.product.productId,
        purchaseToken: `mock-token-${counter || 1}`,
        orderId: `MOCK-ORDER-${counter || 1}`,
      },
    ]
    return restored
  },
}

/** The outcome the developer panel offers, in the order it offers them. */
export const MOCK_OUTCOMES: { value: MockOutcome; label: string }[] = [
  { value: 'success', label: 'Purchase succeeds' },
  { value: 'cancelled', label: 'Customer cancels' },
  { value: 'failed', label: 'The purchase fails' },
]
