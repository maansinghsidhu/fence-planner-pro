import { initializeApp, type FirebaseApp } from 'firebase/app'
import { browserPopupRedirectResolver, getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getFunctions, type Functions } from 'firebase/functions'

/**
 * Firebase project: app1-9a6c0.
 * The Web API key is a browser key restricted to Firebase's own APIs, which
 * is what the client SDK expects. Values come from VITE_ vars so the build
 * can target a different project without a code change.
 */
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyD4RapIPVd1ZpXVpQpMQ60hpeSmbMI_eKw',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'app1-9a6c0.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'app1-9a6c0',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'app1-9a6c0.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '333602958668',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ?? '1:333602958668:web:7ce1349426250f5037b3e9',
}

export const app: FirebaseApp = initializeApp(firebaseConfig)

/**
 * On Android and iOS user agents Firebase Auth eagerly opens its Google
 * sign-in iframe while it starts up, because that is how it picks up a
 * redirect that came back from Google. The iframe needs gapi.iframes, which
 * can take a very long time to load inside a WebView, and Firebase delays
 * telling the app who is signed in until it settles. That left the account
 * page stuck on "Loading..." on Android.
 *
 * We only use the popup flow, never a redirect, so nothing is lost by
 * waiting until the user actually taps "Continue with Google".
 */
const resolverClass = browserPopupRedirectResolver as unknown as {
  prototype: Record<string, unknown>
}
Object.defineProperty(resolverClass.prototype, '_shouldInitProactively', {
  get: () => false,
  configurable: true,
})

export const auth: Auth = getAuth(app)
export const db: Firestore = getFirestore(app)
export const functions: Functions = getFunctions(app, 'us-central1')

export const PROJECT_ID = firebaseConfig.projectId
export const FIREBASE_REGION = 'us-central1'
export const IS_EMULATOR = import.meta.env.VITE_USE_EMULATORS === '1'
