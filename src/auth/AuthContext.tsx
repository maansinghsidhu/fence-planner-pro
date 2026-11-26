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
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from 'firebase/auth'
import { auth } from '@/firebase'
import { syncProfile } from '@/lib/cloud'
import { syncProEntitlement } from '@/lib/purchases'
import { MOCK_PRO } from '@/lib/devFlags'

export interface AuthContextValue {
  user: User | null
  loading: boolean
  /** True when the signed-in account has the Pro entitlement. */
  pro: boolean
  displayName: string
  email: string
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  /** Re-read the Pro claim from the server. */
  refreshPro: () => Promise<boolean>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [pro, setPro] = useState(false)
  const syncedUid = useRef<string | null>(null)
  const restoredUid = useRef<string | null>(null)

  const readPro = useCallback(async (u: User | null) => {
    if (!u) {
      setPro(false)
      return false
    }
    try {
      const token = await u.getIdTokenResult()
      const claims = token.claims as { pro?: boolean } | undefined
      // The Pro state is a claim the server sets. A mocked build can say so
      // locally, so the purchase flow can be walked through end to end.
      const isPro = claims?.pro === true || MOCK_PRO
      setPro(isPro)
      return isPro
    } catch {
      return false
    }
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      await readPro(u)
      setLoading(false)

      if (!u) {
        syncedUid.current = null
        restoredUid.current = null
        return
      }

      // Keep a profile document for the account. It is cheap and idempotent.
      if (syncedUid.current !== u.uid) {
        syncedUid.current = u.uid
        void syncProfile().catch(() => {})
      }

      // Bring the Pro entitlement in line with what Google Play says the
      // account owns. This covers a fresh purchase, a reinstall and a
      // purchase that could not be confirmed the first time.
      if (restoredUid.current !== u.uid) {
        restoredUid.current = u.uid
        void syncProEntitlement()
          .then(async (granted) => {
            if (!granted) return
            await u.getIdToken(true)
            await readPro(u)
          })
          .catch(() => {})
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
  }, [readPro])

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
  }, [])

  const signInWithGoogle = useCallback(async () => {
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

  const refreshPro = useCallback(async () => {
    if (!user) return false
    // Force a token refresh so a freshly set custom claim is picked up.
    await user.getIdToken(true)
    return readPro(user)
  }, [user, readPro])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      pro,
      displayName: user?.displayName ?? '',
      email: user?.email ?? '',
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      refreshPro,
    }),
    [user, loading, pro, signIn, signUp, signInWithGoogle, signOut, resetPassword, refreshPro],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
