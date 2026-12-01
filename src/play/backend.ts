import {
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  type DocumentData,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import {
  RecentLoginRequiredError,
  type AuthUserSummary,
  type BackendAdapter,
  type PriceOverrides,
  type SavedProject,
} from '@/backend/types'
import { capHistory } from '@/lib/ai/advisorCore'
import type { AdvisorAnswer } from '@/lib/ai/types'
import {
  FIREBASE_TENANT_ID,
  FIRESTORE_DATABASE_ID,
  auth,
  db,
  functions,
  isFirebaseConfigured,
} from './firebase'
import { isNativePlatform, signInWithGoogleNative } from './googleNative'
import { friendlyAuthError } from './authErrors'

const RECENT_LOGIN_MAX_AGE_MS = 5 * 60 * 1000

function requireAuth(): Auth {
  if (!auth) {
    throw new Error('Cloud sign-in is unavailable in Local Preview mode.')
  }
  return auth
}

function requireDb(): Firestore {
  if (!db) {
    throw new Error('Cloud sync is unavailable in Local Preview mode.')
  }
  return db
}

function toUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    providerIds: (user.providerData ?? []).map((p) => p.providerId).filter(Boolean),
    lastSignInTime: user.metadata?.lastSignInTime,
  }
}

export function isRequiresRecentLoginError(err: unknown): boolean {
  if (err instanceof RecentLoginRequiredError) return true
  if (typeof err === 'object' && err !== null && 'code' in err) {
    if ((err as { code?: unknown }).code === 'auth/requires-recent-login') {
      return true
    }
  }
  const message = err instanceof Error ? err.message : ''
  return message.includes('auth/requires-recent-login')
}

async function getLastAuthTimestampMs(user: User): Promise<number | null> {
  if (typeof user.getIdTokenResult === 'function') {
    try {
      const tokenResult = await user.getIdTokenResult()
      const ms = Date.parse(tokenResult.authTime)
      if (Number.isFinite(ms)) return ms
    } catch {
      // Fall back to metadata if token inspection is unavailable.
    }
  }
  const lastSignIn = user.metadata?.lastSignInTime
  if (lastSignIn) {
    const ms = Date.parse(lastSignIn)
    if (Number.isFinite(ms)) return ms
  }
  return null
}

async function isLoginStaleForDeletion(user: User): Promise<boolean> {
  const authMs = await getLastAuthTimestampMs(user)
  if (authMs === null) return false
  return Date.now() - authMs >= RECENT_LOGIN_MAX_AGE_MS
}

function stripServerOnlyUserFields(data: DocumentData): DocumentData {
  // firestore.rules rejects client create of /users/{uid} if `pro` is present.
  const { pro: _pro, ...rest } = data
  return rest
}

interface AiPhotoReading {
  postCount: number | null
  estimatedHeightFt: number | null
  material: string | null
  style: string | null
  confidence: 'low' | 'medium' | 'high'
  notes: string
}

export const backend: BackendAdapter = {
  flavor: 'play',
  isFirebaseConfigured: isFirebaseConfigured && auth !== null && db !== null,
  tenantId: FIREBASE_TENANT_ID,
  databaseId: FIRESTORE_DATABASE_ID,
  feedbackUrl: 'mailto:support@maani-apps.firebaseapp.com?subject=Fence%20Planner%20Pro%20Feedback',

  subscribeAuthState(cb) {
    if (!auth) {
      cb(null)
      return () => {}
    }
    return onAuthStateChanged(auth, (u) => {
      cb(toUserSummary(u))
    })
  },

  async signInWithEmail(email, password) {
    const a = requireAuth()
    try {
      await signInWithEmailAndPassword(a, email, password)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Could not sign in.'), { cause: err })
    }
  },

  async signUpWithEmail(name, email, password) {
    const a = requireAuth()
    try {
      const cred = await createUserWithEmailAndPassword(a, email, password)
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() })
      }
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Could not create your account.'), { cause: err })
    }
  },

  async signInWithGoogle() {
    const a = requireAuth()
    try {
      if (isNativePlatform()) {
        const { idToken, rawNonce } = await signInWithGoogleNative()
        const credential = rawNonce
          ? new OAuthProvider('google.com').credential({ idToken, rawNonce })
          : GoogleAuthProvider.credential(idToken)
        await signInWithCredential(a, credential)
        return
      }
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      await signInWithPopup(a, provider)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Google sign-in failed.'), { cause: err })
    }
  },

  async signOut() {
    if (!auth) return
    await fbSignOut(auth)
  },

  async sendPasswordReset(email) {
    const a = requireAuth()
    try {
      await sendPasswordResetEmail(a, email)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Could not send reset email.'), { cause: err })
    }
  },

  async reauthenticateWithPassword(password) {
    const a = requireAuth()
    const current = a.currentUser
    if (!current || !current.email) {
      throw new Error('No email account is currently signed in.')
    }
    try {
      const cred = EmailAuthProvider.credential(current.email, password)
      await reauthenticateWithCredential(current, cred)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Password verification failed.'), { cause: err })
    }
  },

  async reauthenticateWithGoogle() {
    const a = requireAuth()
    const current = a.currentUser
    if (!current) {
      throw new Error('No signed-in account to verify.')
    }
    try {
      if (isNativePlatform()) {
        const { idToken, rawNonce } = await signInWithGoogleNative()
        const credential = rawNonce
          ? new OAuthProvider('google.com').credential({ idToken, rawNonce })
          : GoogleAuthProvider.credential(idToken)
        await reauthenticateWithCredential(current, credential)
        return
      }
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      await reauthenticateWithPopup(current, provider)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Google verification failed.'), { cause: err })
    }
  },

  async deleteCurrentAccount() {
    const a = requireAuth()
    const firestore = requireDb()
    const current = a.currentUser
    if (!current) throw new Error('No signed-in account to delete.')

    // Pre-flight recent-login check before mutating Firestore so stale sessions
    // prompt for re-authentication BEFORE deleting cloud projects or profile docs.
    if (await isLoginStaleForDeletion(current)) {
      throw new RecentLoginRequiredError()
    }

    const uid = current.uid
    const projectsRef = collection(firestore, 'users', uid, 'projects')
    const userRef = doc(firestore, 'users', uid)

    const projectsSnap = await getDocs(projectsRef)
    const userSnap = await getDoc(userRef)
    const userBackup = userSnap.exists() ? stripServerOnlyUserFields(userSnap.data()) : null

    const deletedProjects: Array<{ ref: DocumentReference; data: DocumentData }> = []
    let deletedUserDoc = false

    try {
      for (const d of projectsSnap.docs) {
        const data = d.data()
        await deleteDoc(d.ref)
        deletedProjects.push({ ref: d.ref, data })
      }
      if (userSnap.exists()) {
        await deleteDoc(userRef)
        deletedUserDoc = true
      }

      await deleteUser(current)
    } catch (err) {
      await Promise.allSettled([
        ...deletedProjects.map(({ ref, data }) => setDoc(ref, data)),
        ...(deletedUserDoc && userBackup !== null ? [setDoc(userRef, userBackup)] : []),
      ])

      if (isRequiresRecentLoginError(err)) {
        throw new RecentLoginRequiredError()
      }
      throw new Error(friendlyAuthError(err, 'Could not delete the account.'), { cause: err })
    }
  },

  async syncProfile() {
    if (!functions) return { ok: false }
    const fn = httpsCallable<Record<string, never>, { ok: boolean }>(functions, 'fenceSyncProfile')
    const res = await fn({})
    return res.data
  },

  async listCloudProjects(uid) {
    const firestore = requireDb()
    const q = query(
      collection(firestore, 'users', uid, 'projects'),
      orderBy('updatedAt', 'desc'),
      limit(200),
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => {
      const data = d.data() as Omit<SavedProject, 'id'>
      return { ...data, id: d.id }
    })
  },

  async saveCloudProject(uid, project) {
    const firestore = requireDb()
    const { id, ...rest } = project
    await setDoc(doc(collection(firestore, 'users', uid, 'projects'), id), rest, { merge: true })
  },

  async deleteCloudProject(uid, id) {
    const firestore = requireDb()
    await deleteDoc(doc(collection(firestore, 'users', uid, 'projects'), id))
  },

  async loadCloudPriceBook(uid) {
    const firestore = requireDb()
    const snap = await getDoc(doc(firestore, 'users', uid))
    if (!snap.exists()) return {}
    const data = snap.data() as { priceBook?: { prices?: PriceOverrides } }
    return data.priceBook?.prices ?? {}
  },

  async saveCloudPriceBook(uid, prices) {
    const firestore = requireDb()
    await setDoc(
      doc(firestore, 'users', uid),
      { priceBook: { prices, updatedAt: Date.now() } },
      { merge: true },
    )
  },

  async askCloudAdvisor({ question, history, context }) {
    if (!functions) {
      throw new Error('Cloud AI advisor is unavailable in Local Preview mode.')
    }
    const fn = httpsCallable<
      { question: string; history: { role: 'user' | 'assistant'; text: string }[]; context: unknown },
      AdvisorAnswer
    >(functions, 'fenceAskAdvisor')
    const res = await fn({ question, history: capHistory(history), context })
    return res.data
  },

  async analyzeCloudPhoto(imageBase64) {
    if (!functions) {
      throw new Error('Cloud photo AI is unavailable in Local Preview mode.')
    }
    const fn = httpsCallable<{ imageBase64: string }, AiPhotoReading>(
      functions,
      'fenceAnalyzeFencePhoto',
    )
    const res = await fn({ imageBase64 })
    const data = res.data
    return {
      postCount: data.postCount ?? 0,
      heightFt: data.estimatedHeightFt ?? 0,
      material: data.material ?? '',
      confidence:
        data.confidence === 'high' || data.confidence === 'medium' ? data.confidence : 'low',
      notes: data.notes ?? '',
      source: 'cloud',
    }
  },
}
