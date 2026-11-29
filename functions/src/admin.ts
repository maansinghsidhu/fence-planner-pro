import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'

const app = initializeApp()

export const adminAuth = getAuth(app)

/**
 * The tenant that holds this app's accounts.
 *
 * The project is shared with the other two apps, and each app has its own
 * tenant, so a user lookup has to say which pool it is looking in.
 */
export const TENANT_ID = process.env.FIREBASE_TENANT_ID ?? 'fence-planner-py4om'

/** The Auth for this app's own users. */
export const tenantAuth = adminAuth.tenantManager().authForTenant(TENANT_ID)

/**
 * The database that holds this app's data.
 *
 * It is a named database, not the default one, so this app's `users`
 * collection is not the one the other two apps use.
 */
export const adminDb = getFirestore(app, 'fence')

export const PROJECT_ID = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'maani-apps'
export const REGION = 'us-central1'

export interface FenceReading {
  postCount: number | null
  estimatedHeightFt: number | null
  material: string | null
  style: string | null
  confidence: 'low' | 'medium' | 'high'
  notes: string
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



