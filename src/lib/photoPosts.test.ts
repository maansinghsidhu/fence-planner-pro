import { describe, expect, it } from 'vitest'
import { countPosts, type ImagePixels } from '@/lib/photoPosts'

/**
 * The on-device post counter, against drawn fences.
 */

/** A light background with dark vertical bars on it. */
function drawFence(bars: number, width = 240, height = 120): ImagePixels {
  const data = new Uint8ClampedArray(width * height * 4)
  const barWidth = 6
  const spacing = Math.floor(width / bars)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inBar = bars > 0 && x % spacing < barWidth
      const v = inBar ? 40 : 205
      const i = (y * width + x) * 4
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
      data[i + 3] = 255
    }
  }
  return { width, height, data }
}

describe('counting the posts in a photo', () => {
  it('finds the posts in a drawn fence', () => {
    const { count, confidence } = countPosts(drawFence(6))
    expect(count).toBe(6)
    expect(confidence).toBeGreaterThan(0)
  })

  it('finds a different number of posts', () => {
    expect(countPosts(drawFence(4)).count).toBe(4)
    expect(countPosts(drawFence(9)).count).toBe(9)
  })

  it('finds nothing in a blank wall', () => {
    const width = 120
    const height = 80
    const data = new Uint8ClampedArray(width * height * 4).fill(180)
    const { count, confidence } = countPosts({ width, height, data })
    expect(count).toBe(0)
    expect(confidence).toBe(0)
  })

  it('is not sure about a photo with nothing in it', () => {
    const width = 60
    const height = 40
    const data = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < data.length; i += 4) {
      const v = 100 + Math.round(20 * Math.sin(i))
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
      data[i + 3] = 255
    }
    const { count } = countPosts({ width, height, data })
    expect(count).toBe(0)
  })

  it('says nothing about a photo too small to read', () => {
    expect(countPosts({ width: 2, height: 2, data: new Uint8ClampedArray(16) })).toEqual({
      count: 0,
      confidence: 0,
    })
  })
})
