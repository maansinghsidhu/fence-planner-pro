import { backend } from '@backend'

export interface SyncProfileResult {
  ok: boolean
}

/**
 * Create or refresh the caller's profile document.
 */
export function syncProfile(): Promise<SyncProfileResult> {
  return backend.syncProfile()
}
