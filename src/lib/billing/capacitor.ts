import { registerPlugin } from '@capacitor/core'
import type {
  BillingProduct,
  BillingPurchase,
  BillingRestoredPurchase,
  BillingService,
} from './types'

/**
 * Google Play Billing, over the Capacitor plugin.
 *
 * The Android implementation lives in
 * android/app/src/main/java/.../InAppBillingPlugin.java and talks to
 * com.android.billingclient directly. On the web the plugin is simply
 * absent, and every call here reports that cleanly.
 */

export interface InAppBillingPlugin {
  /** Initialise the billing client and report whether it is ready. */
  initialize(): Promise<{ available: boolean }>
  /** Product ids to look up. */
  queryProducts(options: { productIds: string[]; type: 'inapp' | 'subs' }): Promise<{
    products: BillingProduct[]
  }>
  /** Start a purchase for a product id. */
  purchase(options: { productId: string; type: 'inapp' | 'subs' }): Promise<BillingPurchase>
  /** Acknowledge a purchase with the server. */
  acknowledge(options: { purchaseToken: string; productId: string }): Promise<{ acknowledged: boolean }>
  /** Ask Google for everything this account already owns. */
  restore(options: { productIds: string[]; type: 'inapp' | 'subs' }): Promise<{
    purchases: BillingRestoredPurchase[]
  }>
}

const InAppBilling = registerPlugin<InAppBillingPlugin>('InAppBilling', {
  web: () => ({
    initialize: async () => ({ available: false }),
    queryProducts: async () => ({ products: [] }),
    purchase: async () => {
      throw new Error('Google Play Billing is only available in the Android app.')
    },
    acknowledge: async () => ({ acknowledged: false }),
    restore: async () => ({ purchases: [] }),
  }),
})

/**
 * The billing client, connected once.
 *
 * Every call to Play needs the client to be ready first, and the native
 * plugin refuses to do anything until it has been initialised. The attempt
 * is remembered so the customer is not asked to wait for a connection they
 * already have, but a failure is not remembered, so a phone that had no Play
 * account can try again later.
 */
let connection: Promise<boolean> | null = null

async function connect(): Promise<boolean> {
  if (!connection) {
    connection = (async () => {
      try {
        const res = await InAppBilling.initialize()
        return res.available
      } catch {
        return false
      }
    })()
    // A failure is not cached. The next attempt tries again.
    connection.catch(() => {
      connection = null
    })
  }
  const ready = await connection
  if (!ready) connection = null
  return ready
}

export const capacitorBilling: BillingService = {
  async connect() {
    return connect()
  },

  async queryProducts(productIds) {
    if (!(await connect())) return []
    try {
      const res = await InAppBilling.queryProducts({ productIds, type: 'inapp' })
      return res.products ?? []
    } catch {
      return []
    }
  },

  async purchase(productId) {
    if (!(await connect())) {
      throw new Error('Google Play is not available on this device.')
    }
    return InAppBilling.purchase({ productId, type: 'inapp' })
  },

  async acknowledge(purchaseToken, productId) {
    if (!(await connect())) return false
    try {
      const res = await InAppBilling.acknowledge({ purchaseToken, productId })
      return res.acknowledged
    } catch {
      return false
    }
  },

  async restore(productIds) {
    if (!(await connect())) return []
    try {
      const res = await InAppBilling.restore({ productIds, type: 'inapp' })
      return res.purchases ?? []
    } catch {
      return []
    }
  },
}
