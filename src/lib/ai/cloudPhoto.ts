import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import type { PhotoMeasurer } from './types'

/**
 * The photo measurement, done by a vision model on the server.
 *
 * This is the implementation that costs money and needs the photo to leave
 * the phone. The on-device one is tried first.
 */

interface AiReading {
  postCount: number | null
  estimatedHeightFt: number | null
  material: string | null
  style: string | null
  confidence: 'low' | 'medium' | 'high'
  notes: string
}

const analyseFn = httpsCallable<{ imageBase64: string }, AiReading>(
  functions,
  'fenceAnalyzeFencePhoto',
)

export const cloudPhoto: PhotoMeasurer = {
  async measure({ dataUrl }) {
    const res = await analyseFn({ imageBase64: dataUrl })
    const data = res.data
    return {
      postCount: data.postCount ?? 0,
      heightFt: data.estimatedHeightFt ?? 0,
      material: data.material ?? '',
      confidence:
        data.confidence === 'high' || data.confidence === 'medium' ? data.confidence : 'low',
      notes: data.notes ?? '',
      source: 'cloud',
    }
  },
}
