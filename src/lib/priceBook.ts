import { backend } from '@backend'
import type { PriceOverride, PriceOverrides } from '@/backend/types'

export type { PriceOverride, PriceOverrides }

const LOCAL_KEY = 'fpp.priceOverrides.v1'

export function isValidOverride(low: number, high: number): boolean {
  return Number.isFinite(low) && Number.isFinite(high) && low >= 0 && high >= low && high > 0
}

function readLocal(): PriceOverrides {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as PriceOverrides
    if (!parsed || typeof parsed !== 'object') return {}
    const clean: PriceOverrides = {}
    for (const [id, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue
      const { low, high, updatedAt } = value as Partial<PriceOverride>
      if (typeof low !== 'number' || typeof high !== 'number') continue
      clean[id] = { low, high, updatedAt: typeof updatedAt === 'number' ? updatedAt : 0 }
    }
    return clean
  } catch {
    return {}
  }
}

export function loadLocalPriceBook(): PriceOverrides {
  return readLocal()
}

export function saveLocalPriceBook(prices: PriceOverrides): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(prices))
  } catch {
    /* storage can be unavailable in private mode - not fatal */
  }
}

export function mergeOverrides(local: PriceOverrides, cloud: PriceOverrides): PriceOverrides {
  const merged: PriceOverrides = { ...local }
  for (const [id, override] of Object.entries(cloud)) {
    const mine = merged[id]
    if (!mine || override.updatedAt >= mine.updatedAt) merged[id] = override
  }
  return merged
}

export function sameOverrides(a: PriceOverrides, b: PriceOverrides): boolean {
  const aKeys = Object.keys(a)
  const bKeys = Object.keys(b)
  if (aKeys.length !== bKeys.length) return false
  return aKeys.every(
    (id) =>
      b[id] !== undefined &&
      b[id].low === a[id].low &&
      b[id].high === a[id].high &&
      b[id].updatedAt === a[id].updatedAt,
  )
}

export function loadCloudPriceBook(uid: string): Promise<PriceOverrides> {
  return backend.loadCloudPriceBook(uid)
}

export function saveCloudPriceBook(uid: string, prices: PriceOverrides): Promise<void> {
  return backend.saveCloudPriceBook(uid, prices)
}
