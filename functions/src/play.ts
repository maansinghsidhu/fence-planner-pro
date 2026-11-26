import { GoogleAuth } from 'google-auth-library'
import { ANDROID_PACKAGE, PRO_PRODUCT_IDS } from './admin'

const ANDROID_PUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
const API_BASE = 'https://androidpublisher.googleapis.com/androidpublisher/v3'

/**
 * The slice of the Google auth client this module uses. Keeping it behind an
 * interface means the entitlement logic can be tested without a live Play
 * Developer account.
 */
export interface PlayHttpClient {
  request<T>(opts: { url: string; method: string }): Promise<{ data: T }>
}

let cachedAuth: GoogleAuth | null = null

function authClient(): PlayHttpClient {
  if (!cachedAuth) {
    cachedAuth = new GoogleAuth({ scopes: [ANDROID_PUBLISHER_SCOPE] })
  }
  return cachedAuth as unknown as PlayHttpClient
}

export interface PlayPurchase {
  productId: string
  purchaseToken: string
  orderId: string | null
  purchaseTime: number
  purchaseState: number
  acknowledgementState: number
  quantity: number
  regionCode: string | null
  obfuscatedExternalAccountId: string | null
}

interface PlayProductPurchaseResponse {
  orderId?: string
  purchaseTimeMillis?: string
  purchaseState?: number
  consumptionState?: number
  acknowledgementState?: number
  purchaseToken?: string
  productId?: string
  quantity?: number
  regionCode?: string
  obfuscatedExternalAccountId?: string
}

interface PlaySubscriptionResponse {
  subscriptionState?: string
  latestOrderId?: string
  lineItems?: Array<{
    productId?: string
    purchaseTime?: string
    expiryTime?: string
    autoRenewingPlan?: { autoRenewEnabled?: boolean }
    offerDetails?: { basePlanId?: string }
  }>
  acknowledgementState?: number
  regionCode?: string
}

/**
 * Verify a one-time product purchase with the Play Developer API.
 *
 * The call is made with the function's own service account, which has to be
 * invited in the Play Console with "View financial data" and "Manage orders
 * and subscriptions".
 */
export async function verifyProductPurchase(
  productId: string,
  purchaseToken: string,
  client: PlayHttpClient = authClient(),
): Promise<PlayPurchase> {
  const url = `${API_BASE}/applications/${encodeURIComponent(
    ANDROID_PACKAGE,
  )}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(
    purchaseToken,
  )}`

  const res = await client.request<PlayProductPurchaseResponse>({ url, method: 'GET' })
  const data = res.data

  return {
    productId: data.productId ?? productId,
    purchaseToken: data.purchaseToken ?? purchaseToken,
    orderId: data.orderId ?? null,
    purchaseTime: Number(data.purchaseTimeMillis ?? 0),
    purchaseState: data.purchaseState ?? 0,
    acknowledgementState: data.acknowledgementState ?? 0,
    quantity: data.quantity ?? 1,
    regionCode: data.regionCode ?? null,
    obfuscatedExternalAccountId: data.obfuscatedExternalAccountId ?? null,
  }
}

/**
 * Verify a subscription purchase. Subscription state 3 means cancelled but
 * still within the paid period, so it still grants access.
 */
export async function verifySubscriptionPurchase(
  productId: string,
  purchaseToken: string,
  client: PlayHttpClient = authClient(),
): Promise<PlayPurchase> {
  const url = `${API_BASE}/applications/${encodeURIComponent(
    ANDROID_PACKAGE,
  )}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`

  const res = await client.request<PlaySubscriptionResponse>({ url, method: 'GET' })
  const data = res.data
  const item = data.lineItems?.[0]

  return {
    productId: item?.productId ?? productId,
    purchaseToken,
    orderId: data.latestOrderId ?? null,
    purchaseTime: Number(item?.purchaseTime ?? 0),
    // 1 = active, 2 = on hold, 3 = cancelled but still paid, 0 = cancelled and expired
    purchaseState: data.subscriptionState === 'SUBSCRIPTION_STATE_ACTIVE' ? 0 : 1,
    acknowledgementState: data.acknowledgementState ?? 0,
    quantity: 1,
    regionCode: data.regionCode ?? null,
    obfuscatedExternalAccountId: null,
  }
}

/**
 * Acknowledge a purchase so Google does not refund it automatically.
 *
 * Acknowledgement always happens on the server, never in the app. The client
 * cannot be trusted to have bought anything, and acknowledging a purchase we
 * have not verified would take the customer's right to a refund away.
 */
export async function acknowledgeProductPurchase(
  productId: string,
  purchaseToken: string,
  client: PlayHttpClient = authClient(),
): Promise<void> {
  const url = `${API_BASE}/applications/${encodeURIComponent(
    ANDROID_PACKAGE,
  )}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(
    purchaseToken,
  )}:acknowledge`

  await client.request({ url, method: 'POST' })
}

/** True when a product id is one of the products that grants Pro. */
export function isProProduct(productId: string): boolean {
  return PRO_PRODUCT_IDS.includes(productId)
}
