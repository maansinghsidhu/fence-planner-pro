// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type DocData = Record<string, unknown>

const store = new Map<string, DocData>()

const mockAuthState: {
  currentUser: {
    uid: string
    email?: string
    displayName?: string
    metadata?: { lastSignInTime?: string }
    getIdTokenResult?: () => Promise<{ authTime: string }>
  } | null
} = {
  currentUser: null,
}

const deleteUserMock = vi.fn()
const deleteDocSpy = vi.fn()

vi.mock('@/firebase', () => ({
  auth: mockAuthState,
  db: {},
}))

vi.mock('@/lib/cloud', () => ({
  syncProfile: vi.fn().mockResolvedValue({ ok: true }),
}))

vi.mock('./googleNative', () => ({
  isNativePlatform: () => false,
  signInWithGoogleNative: vi.fn(),
}))

vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {
    setCustomParameters = vi.fn()
    static credential = vi.fn()
  },
  OAuthProvider: class {
    credential = vi.fn()
  },
  createUserWithEmailAndPassword: vi.fn(),
  deleteUser: (...args: unknown[]) => deleteUserMock(...args),
  onAuthStateChanged: (_auth: unknown, cb: (u: unknown) => void) => {
    cb(mockAuthState.currentUser)
    return () => {}
  },
  sendPasswordResetEmail: vi.fn(),
  signInWithCredential: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
}))

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...segments: string[]) => ({
    kind: 'collection',
    path: segments.join('/'),
  }),
  doc: (_db: unknown, ...segments: string[]) => ({
    kind: 'doc',
    path: segments.join('/'),
    id: segments[segments.length - 1],
  }),
  getDocs: async (colRef: { path: string }) => {
    const prefix = `${colRef.path}/`
    const docs = [...store.entries()]
      .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
      .map(([path, data]) => ({
        id: path.slice(prefix.length),
        ref: { kind: 'doc', path, id: path.slice(prefix.length) },
        data: () => structuredClone(data),
      }))
    return { docs }
  },
  getDoc: async (docRef: { path: string }) => {
    const data = store.get(docRef.path)
    return {
      exists: () => data !== undefined,
      data: () => (data !== undefined ? structuredClone(data) : undefined),
    }
  },
  deleteDoc: async (docRef: { path: string }) => {
    deleteDocSpy(docRef.path)
    store.delete(docRef.path)
  },
  setDoc: async (docRef: { path: string }, data: DocData) => {
    const isTopLevelUserDoc = /^users\/[^/]+$/.test(docRef.path)
    const isCreate = !store.has(docRef.path)
    // Mirror firestore.rules: clients may not create /users/{uid} with `pro`.
    if (isTopLevelUserDoc && isCreate && 'pro' in data) {
      throw Object.assign(new Error('Missing or insufficient permissions.'), {
        code: 'permission-denied',
      })
    }
    store.set(docRef.path, structuredClone(data))
  },
}))

const { AuthProvider, useAuth } = await import('@/auth/AuthContext')
type AuthContextValue = import('@/auth/AuthContext').AuthContextValue

describe('AuthContext deleteAccount recent-login safety', () => {
  let container: HTMLDivElement
  let root: Root
  let authCtx: AuthContextValue

  function Harness() {
    authCtx = useAuth()
    return null
  }

  beforeEach(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    store.clear()
    deleteUserMock.mockReset()
    deleteDocSpy.mockReset()
    mockAuthState.currentUser = null

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  function mountProvider() {
    act(() => {
      root.render(createElement(AuthProvider, null, createElement(Harness)))
    })
  }

  it('restores all cloud projects and profile data when deleteUser rejects with auth/requires-recent-login', async () => {
    const uid = 'user-1'
    mockAuthState.currentUser = {
      uid,
      email: 'ada@example.com',
      metadata: { lastSignInTime: new Date().toUTCString() },
    }
    store.set(`users/${uid}`, {
      email: 'ada@example.com',
      displayName: 'Ada',
      pro: true,
      priceBook: { prices: { 'wood.post.4x4': { low: 12, high: 16, updatedAt: 100 } } },
    })
    store.set(`users/${uid}/projects/p1`, { name: 'Backyard', updatedAt: 10 })
    store.set(`users/${uid}/projects/p2`, { name: 'Side yard', updatedAt: 20 })

    deleteUserMock.mockRejectedValue(
      Object.assign(new Error('Firebase: Error (auth/requires-recent-login).'), {
        code: 'auth/requires-recent-login',
      }),
    )

    mountProvider()

    await expect(authCtx.deleteAccount()).rejects.toThrow(
      'For security, sign out and sign back in before deleting your account.',
    )

    expect(store.get(`users/${uid}/projects/p1`)).toEqual({ name: 'Backyard', updatedAt: 10 })
    expect(store.get(`users/${uid}/projects/p2`)).toEqual({ name: 'Side yard', updatedAt: 20 })
    expect(store.get(`users/${uid}`)).toEqual({
      email: 'ada@example.com',
      displayName: 'Ada',
      priceBook: { prices: { 'wood.post.4x4': { low: 12, high: 16, updatedAt: 100 } } },
    })
  })

  it('aborts before touching Firestore when sign-in is already older than the recent-login window', async () => {
    const uid = 'user-stale'
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toUTCString()
    mockAuthState.currentUser = {
      uid,
      email: 'stale@example.com',
      metadata: { lastSignInTime: tenMinutesAgo },
      getIdTokenResult: async () => ({ authTime: tenMinutesAgo }),
    }
    store.set(`users/${uid}`, { email: 'stale@example.com', pro: true })
    store.set(`users/${uid}/projects/p1`, { name: 'Front fence', updatedAt: 5 })

    mountProvider()

    await expect(authCtx.deleteAccount()).rejects.toThrow(
      'For security, sign out and sign back in before deleting your account.',
    )

    expect(deleteDocSpy).not.toHaveBeenCalled()
    expect(deleteUserMock).not.toHaveBeenCalled()
    expect(store.get(`users/${uid}`)).toEqual({ email: 'stale@example.com', pro: true })
    expect(store.get(`users/${uid}/projects/p1`)).toEqual({ name: 'Front fence', updatedAt: 5 })
  })

  it('deletes cloud projects, user doc, and auth user when login is recent', async () => {
    const uid = 'user-fresh'
    const justNow = new Date().toUTCString()
    mockAuthState.currentUser = {
      uid,
      email: 'fresh@example.com',
      metadata: { lastSignInTime: justNow },
      getIdTokenResult: async () => ({ authTime: justNow }),
    }
    store.set(`users/${uid}`, { email: 'fresh@example.com' })
    store.set(`users/${uid}/projects/p1`, { name: 'Gate run', updatedAt: 1 })
    deleteUserMock.mockResolvedValue(undefined)

    mountProvider()

    await authCtx.deleteAccount()

    expect(deleteUserMock).toHaveBeenCalledWith(mockAuthState.currentUser)
    expect(store.has(`users/${uid}`)).toBe(false)
    expect(store.has(`users/${uid}/projects/p1`)).toBe(false)
  })
})
