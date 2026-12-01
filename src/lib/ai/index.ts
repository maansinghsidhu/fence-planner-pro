import { cloudPhoto } from './cloudPhoto'
import { localPhoto } from './localPhoto'
import type { PhotoInput, PhotoMeasurement } from './types'

export * from './types'
export { buildContext, capHistory, normaliseAnswer, MAX_HISTORY } from './advisorCore'
export { cloudAdvisor } from './cloudAdvisor'
export { cloudPhoto } from './cloudPhoto'
export { localPhoto } from './localPhoto'

export class CloudAiPausedError extends Error {
  constructor() {
    super(
      'The phone could not count the posts reliably from this photo, and Cloud AI vision is paused in Free preview. Enter the post count manually below or switch to Pro preview in Account.',
    )
    this.name = 'CloudAiPausedError'
  }
}

/**
 * Measure a photo.
 *
 * The phone counts the posts first, because it is free and the photo never
 * leaves the device. The cloud is asked only when the phone is not sure.
 */
export async function measurePhoto(
  input: PhotoInput,
  options: { allowCloud?: boolean } = {},
): Promise<PhotoMeasurement> {
  const { allowCloud = true } = options
  try {
    const local = await localPhoto.measure(input)
    if (local.postCount > 0 && local.confidence !== 'low') return local
  } catch {
    // The phone could not read it. Ask the cloud if allowed.
  }
  if (!allowCloud) {
    throw new CloudAiPausedError()
  }
  return cloudPhoto.measure(input)
}
