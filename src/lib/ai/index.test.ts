import { describe, expect, it, vi } from 'vitest'

vi.mock('./cloudPhoto', () => ({
  cloudPhoto: {
    measure: vi.fn(),
  },
}))

import { CloudAiPausedError, measurePhoto } from './index'
import { localPhoto } from './localPhoto'
import { cloudPhoto } from './cloudPhoto'

describe('measurePhoto', () => {
  it('returns confident on-device measurement without calling cloud', async () => {
    const localSpy = vi.spyOn(localPhoto, 'measure').mockResolvedValueOnce({
      postCount: 8,
      heightFt: 6,
      material: 'wood',
      confidence: 'high',
      notes: 'local',
      source: 'on-device',
    })
    const cloudSpy = vi.mocked(cloudPhoto.measure)
    cloudSpy.mockClear()

    const result = await measurePhoto(
      { dataUrl: 'data:image/png;base64,abc', width: 200, height: 100 },
      { allowCloud: false },
    )

    expect(result.postCount).toBe(8)
    expect(result.source).toBe('on-device')
    expect(cloudSpy).not.toHaveBeenCalled()
    localSpy.mockRestore()
  })

  it('throws CloudAiPausedError when local count is unsure and allowCloud is false', async () => {
    const localSpy = vi.spyOn(localPhoto, 'measure').mockResolvedValueOnce({
      postCount: 0,
      heightFt: 0,
      material: '',
      confidence: 'low',
      notes: 'unsure',
      source: 'on-device',
    })
    const cloudSpy = vi.mocked(cloudPhoto.measure)
    cloudSpy.mockClear()

    await expect(
      measurePhoto(
        { dataUrl: 'data:image/png;base64,abc', width: 200, height: 100 },
        { allowCloud: false },
      ),
    ).rejects.toBeInstanceOf(CloudAiPausedError)
    expect(cloudSpy).not.toHaveBeenCalled()
    localSpy.mockRestore()
  })
})
