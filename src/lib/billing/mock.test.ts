import { beforeEach, describe, expect, it } from 'vitest'
import { MOCK_OUTCOMES, mockBilling, mockState } from './mock'

/**
 * The mocked billing service.
 *
 * The point of the mock is that the purchase flow can be walked through
 * without Google Play, so these tests are about the states a real purchase
 * can end in.
 */

beforeEach(() => {
  mockState.outcome = 'success'
  mockState.delayMs = 0
})

describe('the mocked billing service', () => {
  it('connects', async () => {
    expect(await mockBilling.connect()).toBe(true)
  })

  it('sells the Pro product', async () => {
    const products = await mockBilling.queryProducts(['pro_lifetime'])
    expect(products).toHaveLength(1)
    expect(products[0].productId).toBe('pro_lifetime')
    expect(products[0].price).toBe('$24.99')
  })

  it('does not sell anything else', async () => {
    expect(await mockBilling.queryProducts(['something_else'])).toEqual([])
  })

  it('completes a purchase', async () => {
    const purchase = await mockBilling.purchase('pro_lifetime')
    expect(purchase.productId).toBe('pro_lifetime')
    expect(purchase.purchaseToken).toMatch(/^mock-token-/)
    expect(purchase.orderId).toMatch(/^MOCK-ORDER-/)
    expect(purchase.acknowledged).toBe(false)
  })

  it('gives every purchase its own token', async () => {
    const first = await mockBilling.purchase('pro_lifetime')
    const second = await mockBilling.purchase('pro_lifetime')
    expect(first.purchaseToken).not.toBe(second.purchaseToken)
  })

  it('reports a cancelled purchase', async () => {
    mockState.outcome = 'cancelled'
    await expect(mockBilling.purchase('pro_lifetime')).rejects.toThrow(/cancelled/i)
  })

  it('reports a failed purchase', async () => {
    mockState.outcome = 'failed'
    await expect(mockBilling.purchase('pro_lifetime')).rejects.toThrow()
  })

  it('acknowledges a purchase', async () => {
    expect(await mockBilling.acknowledge('mock-token-1', 'pro_lifetime')).toBe(true)
  })

  it('finds the purchase again when it is restored', async () => {
    await mockBilling.purchase('pro_lifetime')
    const restored = await mockBilling.restore(['pro_lifetime'])
    expect(restored).toHaveLength(1)
    expect(restored[0].productId).toBe('pro_lifetime')
  })

  it('has nothing to restore when the purchase did not happen', async () => {
    mockState.outcome = 'cancelled'
    expect(await mockBilling.restore(['pro_lifetime'])).toEqual([])
  })

  it('offers every outcome the panel offers', () => {
    expect(MOCK_OUTCOMES.map((o) => o.value)).toEqual(['success', 'cancelled', 'failed'])
  })
})
