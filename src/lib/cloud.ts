import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'

/**
 * Thin, typed wrappers around the Cloud Functions this app calls.
 *
 * Everything that talks to the server goes through here so the request and
 * response shapes live in one place.
 */

export interface SyncProfileResult {
  ok: boolean
}

const syncProfileFn = httpsCallable<Record<string, never>, SyncProfileResult>(
  functions,
  'fenceSyncProfile',
)

/**
 * Create or refresh the caller's profile document.
 */
export function syncProfile() {
  return syncProfileFn({})
}
