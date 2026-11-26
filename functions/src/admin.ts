import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'

initializeApp()

export const adminAuth = getAuth()
export const adminDb = getFirestore()

export const PROJECT_ID = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'app1-9a6c0'
export const REGION = 'us-central1'

/** The Android package name registered in Google Play. */
export const ANDROID_PACKAGE = process.env.ANDROID_PACKAGE ?? 'app.fenceplanner.pro'

/** Product ids that grant Pro. */
export const PRO_PRODUCT_IDS = (process.env.PRO_PRODUCT_IDS ?? 'pro_lifetime')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

export interface FenceReading {
  postCount: number | null
  estimatedHeightFt: number | null
  material: string | null
  style: string | null
  confidence: 'low' | 'medium' | 'high'
  notes: string
}

/**
 * Read the Pro flag out of a user's custom claims.
 */
export async function isPro(uid: string): Promise<boolean> {
  const user = await adminAuth.getUser(uid)
  return (user.customClaims?.pro as boolean | undefined) === true
}

/**
 * Set or clear the Pro entitlement.
 *
 * The claim lives on the ID token, so the client refreshes its token after a
 * purchase and picks the change up immediately.
 */
export async function setPro(uid: string, pro: boolean): Promise<void> {
  const user = await adminAuth.getUser(uid)
  const claims = { ...(user.customClaims ?? {}) }
  if (pro) {
    claims.pro = true
    claims.proSince = Date.now()
  } else {
    delete claims.pro
    delete claims.proSince
  }
  await adminAuth.setCustomUserClaims(uid, claims)
}

/**
 * Keep a profile document for each signed-in user.
 */
export async function ensureUserDoc(
  uid: string,
  email: string | undefined,
  displayName: string | undefined,
): Promise<void> {
  const ref = adminDb.collection('users').doc(uid)
  const existing = await ref.get()
  const payload = {
    email: email ?? existing.get('email') ?? null,
    displayName: displayName ?? existing.get('displayName') ?? null,
    lastSeenAt: FieldValue.serverTimestamp(),
    ...(existing.exists ? {} : { createdAt: Timestamp.now() }),
  }
  await ref.set(payload, { merge: true })
}

/**
 * Store a purchase record so refunds and charges can be traced later.
 */
export async function recordPurchase(
  uid: string,
  purchase: {
    productId: string
    purchaseToken: string
    orderId: string | null
    purchaseTime: number
    source: 'play'
  },
): Promise<void> {
  await adminDb
    .collection('users')
    .doc(uid)
    .collection('purchases')
    .doc(purchase.purchaseToken)
    .set(
      {
        ...purchase,
        purchaseTime: Timestamp.fromMillis(purchase.purchaseTime),
        recordedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
}

/**
 * Bind a purchase token to one account.
 *
 * A purchase token is the only proof of a sale, and the same token can be
 * replayed by anyone who has it. Binding it to the account that paid for it
 * means a second account cannot claim the same purchase later.
 */
export async function bindPurchase(
  purchaseToken: string,
  uid: string,
  productId: string,
  orderId: string | null,
): Promise<void> {
  await adminDb
    .collection('purchaseBindings')
    .doc(purchaseToken)
    .set(
      {
        uid,
        productId,
        orderId,
        boundAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
}

/**
 * The account a purchase token is bound to, or null when it is unbound.
 */
export async function findPurchaseOwner(purchaseToken: string): Promise<string | null> {
  const snap = await adminDb.collection('purchaseBindings').doc(purchaseToken).get()
  if (!snap.exists) return null
  return (snap.get('uid') as string | undefined) ?? null
}
