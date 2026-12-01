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
import { backend } from '@backend'
import type { AppFlavor, AuthUserSummary } from '@/backend/types'

export interface AuthContextValue {
  user: AuthUserSummary | null
  loading: boolean
  flavor: AppFlavor
  isFirebaseConfigured: boolean
  feedbackUrl: string
  displayName: string
  email: string
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  reauthenticateWithPassword: (password: string) => Promise<void>
  reauthenticateWithGoogle: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserSummary | null>(null)
  const [loading, setLoading] = useState<boolean>(
    backend.flavor === 'play' && backend.isFirebaseConfigured,
  )
  const syncedUid = useRef<string | null>(null)

  useEffect(() => {
    const unsub = backend.subscribeAuthState((u) => {
      setUser(u)
      setLoading(false)

      if (!u) {
        syncedUid.current = null
        return
      }

      if (syncedUid.current !== u.uid) {
        syncedUid.current = u.uid
        void backend.syncProfile().catch(() => {})
      }
    })

    // Core calculator never requires sign-in; ensure loading never stalls UI.
    const giveUp = window.setTimeout(() => setLoading(false), 3000)
    return () => {
      unsub()
      window.clearTimeout(giveUp)
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await backend.signInWithEmail(email, password)
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    await backend.signUpWithEmail(name, email, password)
    const trimmed = name.trim()
    if (trimmed) {
      setUser((prev) => (prev ? { ...prev, displayName: trimmed } : prev))
      void backend.syncProfile().catch(() => {})
    }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    await backend.signInWithGoogle()
  }, [])

  const signOut = useCallback(async () => {
    await backend.signOut()
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await backend.sendPasswordReset(email)
  }, [])

  const reauthenticateWithPassword = useCallback(async (password: string) => {
    await backend.reauthenticateWithPassword(password)
  }, [])

  const reauthenticateWithGoogle = useCallback(async () => {
    await backend.reauthenticateWithGoogle()
  }, [])

  const deleteAccount = useCallback(async () => {
    await backend.deleteCurrentAccount()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      flavor: backend.flavor,
      isFirebaseConfigured: backend.isFirebaseConfigured,
      feedbackUrl: backend.feedbackUrl,
      displayName: user?.displayName ?? '',
      email: user?.email ?? '',
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      reauthenticateWithPassword,
      reauthenticateWithGoogle,
      deleteAccount,
    }),
    [
      user,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      reauthenticateWithPassword,
      reauthenticateWithGoogle,
      deleteAccount,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
