import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { defineString } from 'firebase-functions/params'
import { setGlobalOptions } from 'firebase-functions/v2'
import {
  ANDROID_PACKAGE,
  PRO_PRODUCT_IDS,
  PROJECT_ID,
  bindPurchase,
  ensureUserDoc,
  findPurchaseOwner,
  isPro,
  recordPurchase,
  setPro,
} from './admin'
import { analyseFencePhoto } from './ai'
import {
  askAdvisor as askAdvisorModel,
  isModelUnavailable,
  type AdvisorContext,
  type AdvisorMessage,
} from './advisor'
import {
  acknowledgeProductPurchase,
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
 * Ask the AI advisor about a job. Pro only.
 *
 * The contractor describes the job in their own words and the advisor helps
 * them think it through. The conversation is carried by the caller, so the
 * function holds no state.
 */
export const askAdvisor = onCall(
  { timeoutSeconds: 90, memory: '1GiB' },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in to continue.')
    }
    if (!(await isPro(request.auth.uid))) {
      throw new HttpsError('permission-denied', 'The AI advisor is a Pro feature.')
    }

    const question = request.data?.question
    if (typeof question !== 'string' || question.trim().length < 10) {
      throw new HttpsError('invalid-argument', 'Describe the job in a sentence or two.')
    }
    if (question.length > 2000) {
      throw new HttpsError('invalid-argument', 'That description is too long.')
    }

    const rawHistory = request.data?.history
    if (rawHistory !== undefined && !Array.isArray(rawHistory)) {
      throw new HttpsError('invalid-argument', 'The conversation is not in the right shape.')
    }

    const history: AdvisorMessage[] = []
    for (const entry of (Array.isArray(rawHistory) ? rawHistory : []) as unknown[]) {
      const item = entry as { role?: unknown; text?: unknown }
      if (item?.role !== 'user' && item?.role !== 'assistant') continue
      if (typeof item?.text !== 'string' || item.text.trim().length === 0) continue
      history.push({ role: item.role, text: item.text })
    }
    if (history.length > 20) {
      throw new HttpsError('invalid-argument', 'That conversation is too long to follow.')
    }

    const rawContext = (request.data?.context ?? {}) as Partial<AdvisorContext>
    const context: AdvisorContext = {
      fenceType: typeof rawContext.fenceType === 'string' ? rawContext.fenceType : '',
      heightFt: Number(rawContext.heightFt) || 0,
      spacingFt: Number(rawContext.spacingFt) || 0,
      runFt: Number(rawContext.runFt) || 0,
      posts: Number(rawContext.posts) || 0,
      bags: Number(rawContext.bags) || 0,
      costLow: Number(rawContext.costLow) || 0,
      costHigh: Number(rawContext.costHigh) || 0,
      units: typeof rawContext.units === 'string' ? rawContext.units : 'imperial',
    }

    try {
      return await askAdvisorModel([...history, { role: 'user', text: question.trim() }], context)
    } catch (e) {
      console.error('askAdvisor failed', e)
      if (isModelUnavailable(e)) {
        // The model is not available to this project. That is a project setup
        // problem, not something the contractor can do anything about, so the
        // message stays plain and the detail goes in the log.
        console.error(
          'The model is not available to this project. Open the Vertex AI console for this ' +
            'project once and accept the terms to give it access to the model.',
        )
        throw new HttpsError('failed-precondition', 'The advisor is not available right now.')
      }
      throw new HttpsError('internal', 'The advisor could not be reached. Try again in a moment.')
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

  // A token belongs to the account that paid for it. Reject a replay from a
  // different account rather than handing out a second copy of Pro.
  const owner = await findPurchaseOwner(purchaseToken)
  if (owner && owner !== request.auth.uid) {
    throw new HttpsError('failed-precondition', 'That purchase belongs to a different account.')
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
  await bindPurchase(purchaseToken, request.auth.uid, productId, purchase.orderId)

  // Acknowledge only once the purchase is known to be genuine, so a purchase
  // we could not verify still gets refunded by Google.
  let acknowledged = purchase.acknowledgementState !== 0
  if (!acknowledged) {
    try {
      await acknowledgeProductPurchase(productId, purchaseToken)
      acknowledged = true
    } catch (e) {
      console.error('acknowledge failed', e)
    }
  }

  await setPro(request.auth.uid, true)
  return { ok: true, pro: true, orderId: purchase.orderId, acknowledged }
})

/**
 * Restore Pro after a reinstall.
 *
 * The device tells us which purchases its Play account owns and the server
 * verifies each one. The server never lists every purchase made for the app,
 * because that list belongs to all buyers and not to the caller.
 */
export const restorePlayPurchases = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }

  const purchases = request.data?.purchases
  if (!Array.isArray(purchases)) {
    throw new HttpsError('invalid-argument', 'A list of purchases is required.')
  }

  const restored: string[] = []
  for (const entry of purchases) {
    const productId = entry?.productId
    const purchaseToken = entry?.purchaseToken
    if (typeof productId !== 'string' || typeof purchaseToken !== 'string') continue
    if (!PRO_PRODUCT_IDS.includes(productId)) continue

    const owner = await findPurchaseOwner(purchaseToken)
    if (owner && owner !== request.auth.uid) continue

    let purchase
    try {
      purchase = await verifyProductPurchase(productId, purchaseToken)
    } catch (e) {
      console.error('restorePlayPurchases could not verify a purchase', e)
      continue
    }
    if (purchase.purchaseState !== 0) continue

    await recordPurchase(request.auth.uid, {
      productId,
      purchaseToken,
      orderId: purchase.orderId,
      purchaseTime: purchase.purchaseTime,
      source: 'play',
    })
    await bindPurchase(purchaseToken, request.auth.uid, productId, purchase.orderId)
    restored.push(productId)
  }

  if (restored.length > 0) {
    await setPro(request.auth.uid, true)
  }

  return { ok: true, pro: restored.length > 0, products: restored }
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
