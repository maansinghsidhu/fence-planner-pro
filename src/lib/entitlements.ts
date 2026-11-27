/**
 * What is unlocked.
 *
 * Everything is free today. When the paid tier comes back, this is the one
 * file that changes: the pages ask here instead of deciding for themselves.
 */
export interface Entitlements {
  /** The AI on the server: the advisor, and the photo measurement when the phone is not sure. */
  cloudAI: boolean
  /** Projects and the price book in the cloud. */
  sync: boolean
}

export const ENTITLEMENTS: Entitlements = {
  cloudAI: true,
  sync: true,
}
