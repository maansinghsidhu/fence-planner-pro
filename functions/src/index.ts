import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { defineString } from 'firebase-functions/params'
import { setGlobalOptions } from 'firebase-functions/v2'
import {
  ANDROID_PACKAGE,
  PRO_PRODUCT_IDS,
  PROJECT_ID,
  ensureUserDoc,
  isPro,
  recordPurchase,
  setPro,
} from './admin'
import { analyseFencePhoto } from './ai'
import {
  acknowledgeProductPurchase,
  listOwnedProductIds,
  verifyProductPurchase,
  verifySubscriptionPurchase,
} from './play'

setGlobalOptions({ region: 'us-central1', maxInstances: 10 })

const ANDROID_PACKAGE_PARAM = defineString('ANDROID_PACKAGE', {
  default: ANDROID_PACKAGE,
})

/**
 * Liveness check.
 */
export const health = onCall(async () => {
  return {
    ok: true,
    project: PROJECT_ID,
    package: ANDROID_PACKAGE_PARAM.value(),
    proProducts: PRO_PRODUCT_IDS,
    time: new Date().toISOString(),
  }
})

/**
 * Create or refresh the caller's profile document.
 */
export const syncProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }
  await ensureUserDoc(request.auth.uid, request.auth.token.email, request.auth.token.name)
  return { ok: true }
})

/**
 * Analyse a fence photo. Pro only.
 */
export const analyzeFencePhoto = onCall(
  { timeoutSeconds: 120, memory: '1GiB' },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in to continue.')
    }
    if (!(await isPro(request.auth.uid))) {
      throw new HttpsError('permission-denied', 'Photo measurement is a Pro feature.')
    }

    const imageBase64 = request.data?.imageBase64
    if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
      throw new HttpsError('invalid-argument', 'A photo is required.')
    }
    if (imageBase64.length > 8_000_000) {
      throw new HttpsError('invalid-argument', 'That photo is too large. Try a smaller one.')
    }

    // Strip a data URL prefix if the client sent one.
    const comma = imageBase64.indexOf(',')
    const base64 = comma >= 0 ? imageBase64.slice(comma + 1) : imageBase64
    const mimeMatch = /data:(image\/[a-z+.-]+);base64,/.exec(imageBase64)
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg'

    try {
      const { reading, provider } = await analyseFencePhoto(base64, mimeType)
      return { ...reading, provider }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'The AI service is unavailable.'
      console.error('analyzeFencePhoto failed', e)
      throw new HttpsError('internal', `The photo could not be analysed: ${message}`)
    }
  },
)

/**
 * Verify a Google Play purchase and grant Pro.
 *
 * The purchase token comes from the Play Billing library in the Android app.
 * The server checks it with Google before anything is granted, so the client
 * can never unlock Pro on its own.
 */
export const verifyPlayPurchase = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }

  const productId = request.data?.productId
  const purchaseToken = request.data?.purchaseToken
  if (typeof productId !== 'string' || typeof purchaseToken !== 'string') {
    throw new HttpsError('invalid-argument', 'A product id and purchase token are required.')
  }
  if (!PRO_PRODUCT_IDS.includes(productId)) {
    throw new HttpsError('invalid-argument', 'That product does not grant Pro.')
  }

  let purchase
  try {
    purchase = await verifyProductPurchase(productId, purchaseToken)
  } catch (e) {
    const status = (e as { code?: number }).code
    if (status === 404) {
      throw new HttpsError('not-found', 'Google Play does not know about that purchase.')
    }
    if (status === 401 || status === 403) {
      console.error('Play Developer API rejected the service account', e)
      throw new HttpsError(
        'failed-precondition',
        'The Play Developer API is not authorised for this service account yet. See the setup notes in the README.',
      )
    }
    console.error('verifyPlayPurchase failed', e)
    throw new HttpsError('internal', 'The purchase could not be verified.')
  }

  // purchaseState 0 is purchased, 1 is cancelled, 2 is pending.
  if (purchase.purchaseState !== 0) {
    throw new HttpsError('failed-precondition', 'That purchase is not complete.')
  }

  await recordPurchase(request.auth.uid, {
    productId,
    purchaseToken,
    orderId: purchase.orderId,
    purchaseTime: purchase.purchaseTime,
    source: 'play',
  })

  if (purchase.acknowledgementState === 0) {
    try {
      await acknowledgeProductPurchase(productId, purchaseToken)
    } catch (e) {
      console.error('acknowledge failed', e)
    }
  }

  await setPro(request.auth.uid, true)
  return { ok: true, pro: true, orderId: purchase.orderId }
})

/**
 * Restore Pro after a reinstall by asking Google what the account owns.
 */
export const restorePlayPurchases = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }

  let owned: string[] = []
  try {
    owned = await listOwnedProductIds()
  } catch (e) {
    console.error('restorePlayPurchases failed', e)
    throw new HttpsError('internal', 'Purchases could not be restored.')
  }

  if (owned.length > 0) {
    await setPro(request.auth.uid, true)
  }

  return { ok: true, pro: owned.length > 0, products: owned }
})

/**
 * Check and refresh a subscription. Used by the Android app on launch.
 */
export const verifyPlaySubscription = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }
  const productId = request.data?.productId
  const purchaseToken = request.data?.purchaseToken
  if (typeof productId !== 'string' || typeof purchaseToken !== 'string') {
    throw new HttpsError('invalid-argument', 'A product id and purchase token are required.')
  }

  const purchase = await verifySubscriptionPurchase(productId, purchaseToken)
  const active = purchase.purchaseState === 0
  await setPro(request.auth.uid, active)

  return { ok: true, pro: active, orderId: purchase.orderId }
})
