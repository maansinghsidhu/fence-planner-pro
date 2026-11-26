import { MOCK_BILLING } from '@/lib/devFlags'
import { capacitorBilling } from './capacitor'
import { mockBilling } from './mock'
import type { BillingService } from './types'

/**
 * The billing service the app talks to.
 *
 * The public API below is the same either way, so nothing that buys
 * anything has to know whether it is talking to Google Play.
 */

export const BILLING_PRODUCTS = {
  lifetime: 'pro_lifetime',
} as const

const service: BillingService = MOCK_BILLING ? mockBilling : capacitorBilling

/** True when the billing service is the mock rather than Google Play. */
export const isMockBilling = MOCK_BILLING

export async function isBillingAvailable(): Promise<boolean> {
  return service.connect()
}

/**
 * What the products actually cost.
 *
 * On Android this is the price in the customer's own currency, which is not
 * always the price on the web page.
 */
export async function queryProductPricing(productIds: string[]) {
  return service.queryProducts(productIds)
}

export async function startPurchase(productId: string): Promise<string | null> {
  const purchase = await service.purchase(productId)
  return purchase.purchaseToken
}

/**
 * Acknowledge a purchase with Google.
 *
 * The server does this after it has verified the purchase, so the app never
 * acknowledges anything on its own. The client only calls this as a safety
 * net if the server verified the purchase but could not acknowledge it.
 */
export async function acknowledgePurchase(
  purchaseToken: string,
  productId: string,
): Promise<boolean> {
  return service.acknowledge(purchaseToken, productId)
}

export async function restorePurchases() {
  return service.restore(Object.values(BILLING_PRODUCTS))
}

export type {
  BillingProduct,
  BillingPurchase,
  BillingRestoredPurchase,
  BillingService,
} from './types'
