import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  type DocumentData,
  type DocumentReference,
} from 'firebase/firestore'
import { auth, db } from '@/firebase'
import { syncProfile } from '@/lib/cloud'
import { isNativePlatform, signInWithGoogleNative } from './googleNative'

export interface AuthContextValue {
  user: User | null
  loading: boolean
  displayName: string
  email: string
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const RECENT_LOGIN_MAX_AGE_MS = 5 * 60 * 1000
const RECENT_LOGIN_ERROR =
  'For security, sign out and sign back in before deleting your account.'

function isRequiresRecentLoginError(err: unknown): boolean {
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
      // Fall back to user metadata if token inspection is unavailable.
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
  // firestore.rules rejects client `create` of /users/{uid} if `pro` is present.
  const { pro: _pro, ...rest } = data
  return rest
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const syncedUid = useRef<string | null>(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      setLoading(false)

      if (!u) {
        syncedUid.current = null
        return
      }

      // Keep a profile document for the account. It is cheap and idempotent.
      if (syncedUid.current !== u.uid) {
        syncedUid.current = u.uid
        void syncProfile().catch(() => {})
      }
    })
    // The calculator never needs an account, so a slow or stuck auth listener
    // must not hold the interface hostage. Give up waiting after a short
    // while and let the sign-in form render.
    const giveUp = window.setTimeout(() => setLoading(false), 3000)
    return () => {
      unsub()
      window.clearTimeout(giveUp)
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (isNativePlatform()) {
      const { idToken, rawNonce } = await signInWithGoogleNative()
      const credential = rawNonce
        ? new OAuthProvider('google.com').credential({ idToken, rawNonce })
        : GoogleAuthProvider.credential(idToken)
      await signInWithCredential(auth, credential)
      return
    }
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    await signInWithPopup(auth, provider)
  }, [])

  const signOut = useCallback(async () => {
    await fbSignOut(auth)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }, [])

  const deleteAccount = useCallback(async () => {
    const current = auth.currentUser
    if (!current) throw new Error('No signed-in account to delete.')

    // Pre-flight recent-login check before mutating Firestore so stale sessions
    // abort without deleting cloud projects or server-managed profile fields.
    if (await isLoginStaleForDeletion(current)) {
      throw new Error(RECENT_LOGIN_ERROR)
    }

    const uid = current.uid
    const projectsRef = collection(db, 'users', uid, 'projects')
    const userRef = doc(db, 'users', uid)

    // firestore.rules requires an active authenticated session (isOwner(uid))
    // to delete cloud docs, so we snapshot everything first and delete before
    // deleteUser(current), rolling back on any failure (such as
    // auth/requires-recent-login from clock skew or boundary timing).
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
        throw new Error(RECENT_LOGIN_ERROR, { cause: err })
      }
      throw err
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      displayName: user?.displayName ?? '',
      email: user?.email ?? '',
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      deleteAccount,
    }),
    [user, loading, signIn, signUp, signInWithGoogle, signOut, resetPassword, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
