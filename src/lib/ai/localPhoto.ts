import { countPosts } from '@/lib/photoPosts'
import type { PhotoMeasurer, PhotoMeasurement } from './types'

/**
 * The photo measurement, done on the phone.
 *
 * It counts the posts it can see and says how sure it is. It costs nothing
 * and the photo never leaves the device. When it is not sure, the cloud
 * measurement is asked instead.
 */

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('That photo could not be read.'))
    image.src = dataUrl
  })
}

export const localPhoto: PhotoMeasurer = {
  async measure({ dataUrl }): Promise<PhotoMeasurement> {
    const image = await loadImage(dataUrl)

    // Small is enough to find the posts, and it keeps the arithmetic quick.
    const width = 240
    const height = Math.max(1, Math.round((image.height / image.width) * width))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) {
      return {
        postCount: 0,
        heightFt: 0,
        material: '',
        confidence: 'low',
        notes: '',
        source: 'on-device',
      }
    }
    context.drawImage(image, 0, 0, width, height)
    const pixels = context.getImageData(0, 0, width, height)

    const { count, confidence } = countPosts({
      width: pixels.width,
      height: pixels.height,
      data: pixels.data,
    })

    return {
      postCount: count,
      heightFt: 0,
      material: '',
      confidence: confidence > 0.6 ? 'high' : confidence > 0.3 ? 'medium' : 'low',
      notes: '',
      source: 'on-device',
    }
  },
}
