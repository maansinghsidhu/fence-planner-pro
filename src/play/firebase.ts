import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserPopupRedirectResolver,
  connectAuthEmulator,
  getAuth,
  type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from 'firebase/firestore'
import {
  connectFunctionsEmulator,
  getFunctions,
  type Functions,
} from 'firebase/functions'

/**
 * Isolated Firebase configuration for Fence Planner Pro on `maani-apps`.
 *
 * Strictly scoped to `src/play/` so the `foss` flavor never bundles Firebase.
 * Uses dedicated Identity Platform tenant `fence-planner-py4om` and dedicated
 * Named Firestore database `fence`.
 */
export const FIREBASE_PROJECT_ID =
  import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'maani-apps'
export const FIREBASE_TENANT_ID =
  import.meta.env.VITE_FIREBASE_TENANT_ID ?? 'fence-planner-py4om'
export const FIRESTORE_DATABASE_ID = 'fence'

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyDj-8Hw2H4HGe4IiLVLCMI60_Jmp-001kE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'maani-apps.firebaseapp.com',
  projectId: FIREBASE_PROJECT_ID,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'maani-apps.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '873321321204',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ?? '1:873321321204:web:20591f117454f6e721c4a1',
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    FIREBASE_TENANT_ID &&
    FIRESTORE_DATABASE_ID,
)

export const IS_EMULATOR = import.meta.env.VITE_USE_EMULATORS === '1'

let appInstance: FirebaseApp | null = null
let authInstance: Auth | null = null
let dbInstance: Firestore | null = null
let functionsInstance: Functions | null = null

if (isFirebaseConfigured) {
  try {
    appInstance = initializeApp(firebaseConfig)

    // Defer popup/redirect iframe initialization until user explicitly taps Google Sign-In.
    const resolverClass = browserPopupRedirectResolver as unknown as {
      prototype?: Record<string, unknown>
    }
    if (resolverClass?.prototype) {
      Object.defineProperty(resolverClass.prototype, '_shouldInitProactively', {
        get: () => false,
        configurable: true,
      })
    }

    authInstance = getAuth(appInstance)
    authInstance.tenantId = FIREBASE_TENANT_ID

    dbInstance = getFirestore(appInstance, FIRESTORE_DATABASE_ID)
    functionsInstance = getFunctions(appInstance, 'us-central1')

    if (IS_EMULATOR) {
      connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true })
      connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080)
      connectFunctionsEmulator(functionsInstance, '127.0.0.1', 5001)
    }
  } catch {
    // Graceful Local Preview fallback if Firebase fails to initialize in an offline/unprovisioned CI shell.
    appInstance = null
    authInstance = null
    dbInstance = null
    functionsInstance = null
  }
}

export const app = appInstance
export const auth = authInstance
export const db = dbInstance
export const functions = functionsInstance
