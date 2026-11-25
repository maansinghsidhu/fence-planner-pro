import { GoogleAuth } from 'google-auth-library'
import { ANDROID_PACKAGE, PRO_PRODUCT_IDS } from './admin'

const ANDROID_PUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
const API_BASE = 'https://androidpublisher.googleapis.com/androidpublisher/v3'

let cachedAuth: GoogleAuth | null = null

function authClient(): GoogleAuth {
  if (!cachedAuth) {
    cachedAuth = new GoogleAuth({ scopes: [ANDROID_PUBLISHER_SCOPE] })
  }
  return cachedAuth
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
): Promise<PlayPurchase> {
  const client = await authClient().getClient()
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
): Promise<PlayPurchase> {
  const client = await authClient().getClient()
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
 */
export async function acknowledgeProductPurchase(
  productId: string,
  purchaseToken: string,
): Promise<void> {
  const client = await authClient().getClient()
  const url = `${API_BASE}/applications/${encodeURIComponent(
    ANDROID_PACKAGE,
  )}/purchases/products/${encodeURIComponent(
    productId,
  )}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`

  await client.request({ url, method: 'POST' })
}

/**
 * Ask Google what this account already owns, so a reinstall can restore Pro.
 */
export async function listOwnedProductIds(): Promise<string[]> {
  const client = await authClient().getClient()
  const owned: string[] = []

  for (const productId of PRO_PRODUCT_IDS) {
    try {
      const url = `${API_BASE}/applications/${encodeURIComponent(
        ANDROID_PACKAGE,
      )}/purchases/products/${encodeURIComponent(productId)}?startToken=0&maxResults=50`
      const res = await client.request<{
        purchaseToken?: string[]
        voidedPurchaseToken?: string[]
      }>({ url, method: 'GET' })
      const tokens = res.data.purchaseToken ?? []
      if (tokens.length > 0) owned.push(productId)
    } catch {
      // A product that has never been purchased returns an empty list or a 400.
    }
  }

  return owned
}
