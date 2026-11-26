/**
 * The billing service, as the app sees it.
 *
 * The app does not know whether it is talking to Google Play or to the mock.
 * That is the point: the purchase flow can be developed and demonstrated
 * without a Play account, a published product, or a phone.
 */

export interface BillingProduct {
  productId: string
  title: string
  description: string
  price: string
  currency: string
}

export interface BillingPurchase {
  purchaseToken: string
  productId: string
  orderId: string | null
  acknowledged: boolean
}

export interface BillingRestoredPurchase {
  productId: string
  purchaseToken: string
  orderId: string | null
}

export interface BillingService {
  /** Connect to the billing service. False when it is not available. */
  connect(): Promise<boolean>
  /** What the products cost, in the currency of the account. */
  queryProducts(productIds: string[]): Promise<BillingProduct[]>
  /** Buy a product. */
  purchase(productId: string): Promise<BillingPurchase>
  /** Tell the service the purchase is settled. */
  acknowledge(purchaseToken: string, productId: string): Promise<boolean>
  /** Everything this account already owns. */
  restore(productIds: string[]): Promise<BillingRestoredPurchase[]>
}
