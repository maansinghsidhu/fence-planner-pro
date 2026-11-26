// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The purchase lifecycle, with the Play and Cloud Functions layers mocked.
 *
 * The point of these tests is that the app can never grant itself Pro. Every
 * path has to go through the server, and a failure has to leave the purchase
 * queued rather than lost.
 */

const verifyPlayPurchase = vi.fn()
const restorePlayPurchasesFn = vi.fn()
const startPurchase = vi.fn()
const restore = vi.fn()
const acknowledge = vi.fn()
const billingAvailable = vi.fn()

vi.mock('@/lib/cloud', () => ({
  verifyPlayPurchase: (...args: unknown[]) => verifyPlayPurchase(...args),
  restorePlayPurchases: (...args: unknown[]) => restorePlayPurchasesFn(...args),
  syncProfile: vi.fn(),
}))

vi.mock('@/lib/billing', () => ({
  BILLING_PRODUCTS: { lifetime: 'pro_lifetime' },
  startPurchase: (...args: unknown[]) => startPurchase(...args),
  restorePurchases: (...args: unknown[]) => restore(...args),
  acknowledgePurchase: (...args: unknown[]) => acknowledge(...args),
  isBillingAvailable: (...args: unknown[]) => billingAvailable(...args),
}))

const {
  confirmPurchase,
  flushPendingPurchases,
  listPendingPurchases,
  queuePendingPurchase,
  removePendingPurchase,
  restorePro,
  syncProEntitlement,
} = await import('@/lib/purchases')

describe('pending purchase queue', () => {
  beforeEach(() => {
    localStorage.clear()
    verifyPlayPurchase.mockReset()
    restorePlayPurchasesFn.mockReset()
    startPurchase.mockReset()
    restore.mockReset()
    acknowledge.mockReset()
  })

  it('starts empty', () => {
    expect(listPendingPurchases()).toEqual([])
  })

  it('keeps a purchase that could not be confirmed', () => {
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })
    expect(listPendingPurchases()).toHaveLength(1)
    expect(listPendingPurchases()[0].purchaseToken).toBe('tok-1')
  })

  it('does not queue the same token twice', () => {
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 2 })
    expect(listPendingPurchases()).toHaveLength(1)
  })

  it('forgets a purchase once it is confirmed', () => {
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })
    removePendingPurchase('tok-1')
    expect(listPendingPurchases()).toEqual([])
  })

  it('ignores rubbish in storage', () => {
    localStorage.setItem('fpp.pendingPurchases.v1', '{not json')
    expect(listPendingPurchases()).toEqual([])
    localStorage.setItem('fpp.pendingPurchases.v1', '[{"productId":1}]')
    expect(listPendingPurchases()).toEqual([])
  })
})

describe('confirmPurchase', () => {
  beforeEach(() => {
    localStorage.clear()
    verifyPlayPurchase.mockReset()
    acknowledge.mockReset()
  })

  it('grants Pro when the server confirms the purchase', async () => {
    verifyPlayPurchase.mockResolvedValue({
      data: { ok: true, pro: true, orderId: 'GPA.1', acknowledged: true },
    })

    const outcome = await confirmPurchase('pro_lifetime', 'tok-1')

    expect(outcome.granted).toBe(true)
    expect(outcome.pending).toBe(false)
    expect(verifyPlayPurchase).toHaveBeenCalledWith({
      productId: 'pro_lifetime',
      purchaseToken: 'tok-1',
    })
  })

  it('never grants Pro on its own, even if the server says no', async () => {
    verifyPlayPurchase.mockResolvedValue({
      data: { ok: true, pro: false, orderId: null, acknowledged: true },
    })

    const outcome = await confirmPurchase('pro_lifetime', 'tok-1')

    expect(outcome.granted).toBe(false)
  })

  it('queues the purchase when the server is unreachable', async () => {
    verifyPlayPurchase.mockRejectedValue(
      Object.assign(new Error('network down'), { code: 'functions/unavailable' }),
    )

    const outcome = await confirmPurchase('pro_lifetime', 'tok-1')

    expect(outcome.granted).toBe(false)
    expect(outcome.pending).toBe(true)
    expect(listPendingPurchases()).toHaveLength(1)
  })

  it('does not queue a purchase Google does not recognise', async () => {
    verifyPlayPurchase.mockRejectedValue(
      Object.assign(new Error('not known'), { code: 'functions/not-found' }),
    )

    const outcome = await confirmPurchase('pro_lifetime', 'tok-1')

    expect(outcome.pending).toBe(false)
    expect(listPendingPurchases()).toEqual([])
  })

  it('acknowledges on the client when the server verified but could not acknowledge', async () => {
    verifyPlayPurchase.mockResolvedValue({
      data: { ok: true, pro: true, orderId: 'GPA.1', acknowledged: false },
    })
    acknowledge.mockResolvedValue(true)

    await confirmPurchase('pro_lifetime', 'tok-1')

    expect(acknowledge).toHaveBeenCalledWith('tok-1', 'pro_lifetime')
  })
})

describe('flushPendingPurchases', () => {
  beforeEach(() => {
    localStorage.clear()
    verifyPlayPurchase.mockReset()
  })

  it('confirms the queued purchases and clears the queue', async () => {
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-2', queuedAt: 2 })
    verifyPlayPurchase.mockResolvedValue({
      data: { ok: true, pro: true, orderId: 'GPA.1', acknowledged: true },
    })

    const confirmed = await flushPendingPurchases()

    expect(confirmed).toBe(2)
    expect(listPendingPurchases()).toEqual([])
  })

  it('keeps a purchase that still cannot be confirmed', async () => {
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })
    verifyPlayPurchase.mockRejectedValue(
      Object.assign(new Error('down'), { code: 'functions/unavailable' }),
    )

    const confirmed = await flushPendingPurchases()

    expect(confirmed).toBe(0)
    expect(listPendingPurchases()).toHaveLength(1)
  })

  it('does nothing when the queue is empty', async () => {
    expect(await flushPendingPurchases()).toBe(0)
    expect(verifyPlayPurchase).not.toHaveBeenCalled()
  })
})

describe('syncProEntitlement', () => {
  beforeEach(() => {
    localStorage.clear()
    verifyPlayPurchase.mockReset()
    restorePlayPurchasesFn.mockReset()
    restore.mockReset()
  })

  it('asks the server about the purchases the device owns', async () => {
    restore.mockResolvedValue([
      { productId: 'pro_lifetime', purchaseToken: 'tok-1', orderId: 'GPA.1' },
    ])
    restorePlayPurchasesFn.mockResolvedValue({ data: { ok: true, pro: true, products: ['pro_lifetime'] } })

    const granted = await syncProEntitlement()

    expect(granted).toBe(true)
    expect(restorePlayPurchasesFn).toHaveBeenCalledWith([
      { productId: 'pro_lifetime', purchaseToken: 'tok-1' },
    ])
  })

  it('does nothing when the device owns nothing', async () => {
    restore.mockResolvedValue([])
    expect(await syncProEntitlement()).toBe(false)
    expect(restorePlayPurchasesFn).not.toHaveBeenCalled()
  })

  it('falls back to one at a time when the bulk restore fails', async () => {
    restore.mockResolvedValue([
      { productId: 'pro_lifetime', purchaseToken: 'tok-1', orderId: null },
    ])
    restorePlayPurchasesFn.mockRejectedValue(new Error('boom'))
    verifyPlayPurchase.mockResolvedValue({
      data: { ok: true, pro: true, orderId: 'GPA.1', acknowledged: true },
    })

    expect(await syncProEntitlement()).toBe(true)
    expect(verifyPlayPurchase).toHaveBeenCalledTimes(1)
  })
})

describe('restorePro', () => {
  beforeEach(() => {
    localStorage.clear()
    billingAvailable.mockReset()
    restore.mockReset()
    restorePlayPurchasesFn.mockReset()
    verifyPlayPurchase.mockReset()
  })

  it('says so when the device cannot reach Google Play', async () => {
    // The browser build has no Play Billing plugin, and a buyer who paid on
    // Android must not be told they never bought anything.
    billingAvailable.mockResolvedValue(false)

    const outcome = await restorePro()

    expect(outcome.granted).toBe(false)
    expect(outcome.noPlay).toBe(true)
    expect(outcome.message).toMatch(/not available on this device/i)
    expect(restore).not.toHaveBeenCalled()
  })

  it('reports Pro when Play still owns the purchase', async () => {
    billingAvailable.mockResolvedValue(true)
    restore.mockResolvedValue([
      { productId: 'pro_lifetime', purchaseToken: 'tok-1', orderId: 'GPA.1' },
    ])
    restorePlayPurchasesFn.mockResolvedValue({
      data: { ok: true, pro: true, products: ['pro_lifetime'] },
    })

    const outcome = await restorePro()

    expect(outcome.granted).toBe(true)
    expect(outcome.noPlay).toBe(false)
    expect(outcome.message).toMatch(/active/i)
  })

  it('says when Play shows no purchase', async () => {
    billingAvailable.mockResolvedValue(true)
    restore.mockResolvedValue([])

    const outcome = await restorePro()

    expect(outcome.granted).toBe(false)
    expect(outcome.noPlay).toBe(false)
    expect(outcome.message).toMatch(/does not show/i)
  })

  it('counts the purchases still waiting to be confirmed', async () => {
    billingAvailable.mockResolvedValue(true)
    restore.mockResolvedValue([])
    // The server cannot be reached, so the purchase stays queued.
    verifyPlayPurchase.mockRejectedValue(
      Object.assign(new Error('down'), { code: 'functions/unavailable' }),
    )
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })

    const outcome = await restorePro()

    expect(outcome.pending).toBe(1)
  })

  it('forgets a queued purchase once the server confirms it', async () => {
    billingAvailable.mockResolvedValue(true)
    restore.mockResolvedValue([])
    verifyPlayPurchase.mockResolvedValue({
      data: { ok: true, pro: true, orderId: 'GPA.1', acknowledged: true },
    })
    queuePendingPurchase({ productId: 'pro_lifetime', purchaseToken: 'tok-1', queuedAt: 1 })

    const outcome = await restorePro()

    expect(outcome.granted).toBe(true)
    expect(outcome.pending).toBe(0)
    expect(listPendingPurchases()).toEqual([])
  })
})
