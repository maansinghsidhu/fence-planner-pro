import { acknowledgePurchase, isBillingAvailable, restorePurchases } from './billing'
import { restorePlayPurchases, verifyPlayPurchase, type PlayPurchaseInput } from './cloud'

/**
 * The Google Play purchase lifecycle.
 *
 * Nothing here unlocks Pro by itself. Every path ends in a server call that
 * checks the purchase with Google and sets the Pro claim on the account, so
 * the app can never grant itself the paid features.
 */

const PENDING_KEY = 'fpp.pendingPurchases.v1'

/** A purchase we could not confirm yet, kept so it is not lost. */
export interface PendingPurchase extends PlayPurchaseInput {
  /** When the purchase was first queued, in milliseconds. */
  queuedAt: number
}

function readPending(): PendingPurchase[] {
  try {
    const raw = localStorage.getItem(PENDING_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as PendingPurchase[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (p) => typeof p?.productId === 'string' && typeof p?.purchaseToken === 'string',
    )
  } catch {
    return []
  }
}

function writePending(items: PendingPurchase[]): void {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(items))
  } catch {
    /* storage can be unavailable in private mode - not fatal */
  }
}

/** Purchases waiting to be confirmed with Google. */
export function listPendingPurchases(): PendingPurchase[] {
  return readPending()
}

/**
 * Remember a purchase that could not be confirmed.
 *
 * If the phone is offline, or the server is down, the customer has paid but
 * has not received Pro. Keeping the token means the next launch can finish
 * the job instead of the payment going missing.
 */
export function queuePendingPurchase(purchase: PendingPurchase): void {
  const items = readPending().filter((p) => p.purchaseToken !== purchase.purchaseToken)
  items.push(purchase)
  writePending(items)
}

/** Forget a purchase, usually because it has been confirmed. */
export function removePendingPurchase(purchaseToken: string): void {
  writePending(readPending().filter((p) => p.purchaseToken !== purchaseToken))
}

/**
 * True when the failure was temporary and the purchase is worth retrying.
 *
 * A purchase Google does not know about, or one that belongs to another
 * account, will never succeed, so those are dropped rather than retried for
 * ever.
 */
function isRetryable(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? ''
  if (typeof code === 'string' && code.startsWith('functions/')) {
    return code === 'functions/unavailable' || code === 'functions/internal'
  }
  // A network failure has no code at all.
  return !code
}

export interface PurchaseOutcome {
  /** The account now has Pro. */
  granted: boolean
  /** The purchase is waiting to be confirmed. */
  pending: boolean
  /** A message fit to show the customer. */
  message: string
}

/**
 * Confirm one purchase with the server.
 */
export async function confirmPurchase(
  productId: string,
  purchaseToken: string,
): Promise<PurchaseOutcome> {
  try {
    const res = await verifyPlayPurchase({ productId, purchaseToken })
    removePendingPurchase(purchaseToken)

    // The server verifies first and acknowledges second. If it verified but
    // could not acknowledge, the app can finish that job.
    if (res.data.pro && !res.data.acknowledged) {
      try {
        await acknowledgePurchase(purchaseToken, productId)
      } catch {
        /* Google will refund it, which is better than not acknowledging */
      }
    }

    return {
      granted: res.data.pro,
      pending: false,
      message: res.data.pro
        ? 'Pro is active. Thank you.'
        : 'Google Play confirmed the purchase.',
    }
  } catch (error) {
    if (!isRetryable(error)) {
      removePendingPurchase(purchaseToken)
      const message = (error as { message?: string })?.message ?? 'The purchase could not be verified.'
      return { granted: false, pending: false, message }
    }
    queuePendingPurchase({ productId, purchaseToken, queuedAt: Date.now() })
    return {
      granted: false,
      pending: true,
      message:
        'Purchase received. Pro will switch on as soon as we can confirm it with Google Play, usually within a moment.',
    }
  }
}

/**
 * Try every purchase that is still waiting to be confirmed.
 *
 * Returns how many were confirmed.
 */
export async function flushPendingPurchases(): Promise<number> {
  const pending = readPending()
  if (pending.length === 0) return 0

  let confirmed = 0
  for (const purchase of pending) {
    const outcome = await confirmPurchase(purchase.productId, purchase.purchaseToken)
    if (outcome.granted) confirmed += 1
    if (!outcome.pending) removePendingPurchase(purchase.purchaseToken)
  }
  return confirmed
}

/**
 * Bring the Pro entitlement in line with what Google Play says the account
 * owns.
 *
 * The device asks Play for the purchases on its Play account, then the
 * server checks each one. Returns true when the account has Pro.
 */
export async function syncProEntitlement(): Promise<boolean> {
  const confirmed = await flushPendingPurchases()
  if (confirmed > 0) return true

  const owned = await restorePurchases()
  if (owned.length === 0) return false

  const list = owned.map((p) => ({ productId: p.productId, purchaseToken: p.purchaseToken }))
  try {
    const res = await restorePlayPurchases(list)
    return res.data.pro
  } catch {
    // Fall back to checking one at a time, so one purchase that the server
    // dislikes does not hide the others.
    let granted = false
    for (const purchase of list) {
      const outcome = await confirmPurchase(purchase.productId, purchase.purchaseToken)
      granted = granted || outcome.granted
    }
    return granted
  }
}

export interface RestoreOutcome {
  /** The account has Pro now. */
  granted: boolean
  /** Purchases still waiting to be confirmed. */
  pending: number
  /** True when this device cannot talk to Google Play at all. */
  noPlay: boolean
  /** A message fit to show the customer. */
  message: string
}

/**
 * Look for a Pro purchase and say what happened in words the customer can act on.
 *
 * The browser build cannot reach Google Play, so it says that rather than
 * claiming the account has no purchase. A buyer who paid on Android and is
 * looking at the website should not be told they never bought anything.
 */
export async function restorePro(): Promise<RestoreOutcome> {
  const pending = listPendingPurchases().length

  if (!(await isBillingAvailable())) {
    return {
      granted: false,
      pending,
      noPlay: true,
      message:
        'Google Play is not available on this device right now. Pro is tied to your account, so sign in on the Android app where you bought it.',
    }
  }

  const granted = await syncProEntitlement()
  return {
    granted,
    pending: listPendingPurchases().length,
    noPlay: false,
    message: granted
      ? 'Pro is active. Welcome back.'
      : 'Google Play does not show a Pro purchase on this account.',
  }
}
