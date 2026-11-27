import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'

initializeApp()

export const adminAuth = getAuth()
export const adminDb = getFirestore()

export const PROJECT_ID = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'app1-9a6c0'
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



