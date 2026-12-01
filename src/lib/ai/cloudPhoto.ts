import { backend } from '@backend'
import type { PhotoMeasurer } from './types'

export const cloudPhoto: PhotoMeasurer = {
  measure({ dataUrl }) {
    return backend.analyzeCloudPhoto(dataUrl)
  },
}
