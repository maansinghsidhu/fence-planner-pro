import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { calculate, type EngineOptions, type FenceInput, type FenceResult } from '@/engine'
import { defaultInput, presetFor } from '@/data/presets'
import { useAuth } from '@/auth/AuthContext'
import { useEntitlements } from '@/state/EntitlementContext'
import {
  loadCloudPriceBook,
  loadLocalPriceBook,
  mergeOverrides,
  saveCloudPriceBook,
  saveLocalPriceBook,
  sameOverrides,
  type PriceOverrides,
} from '@/lib/priceBook'

interface CalcContextValue {
  input: FenceInput
  result: FenceResult
  /** Apply a preset, keeping the current run length and layout. */
  applyPreset: (type: FenceInput['fenceType']) => void
  update: (patch: Partial<FenceInput>) => void
  updateLayout: (patch: Partial<FenceInput['layout']>) => void
  setUnits: (units: FenceInput['units']) => void
  includeLabor: boolean
  setIncludeLabor: (v: boolean) => void
  /** The user's own prices, keyed by price book id. */
  priceOverrides: PriceOverrides
  setPriceOverride: (id: string, low: number, high: number) => void
  clearPriceOverride: (id: string) => void
  resetAllOverrides: () => void
  /** Force an immediate cloud price-book merge & save when signed in. */
  syncBookNow: () => Promise<void>
  /** Reload price book overrides from localStorage (e.g., after JSON backup restore). */
  reloadPriceBookFromStorage: () => void
  /** How many prices the user has changed. */
  overrideCount: number
}

const CalcContext = createContext<CalcContextValue | null>(null)

const STORAGE_KEY = 'fpp.input.v1'

function loadStored(): FenceInput | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as FenceInput
    if (!parsed || typeof parsed !== 'object' || !parsed.layout) return null
    return { ...defaultInput(), ...parsed }
  } catch {
    return null
  }
}

export function CalcProvider({ children }: { children: ReactNode }) {
  const [input, setInput] = useState<FenceInput>(() => loadStored() ?? defaultInput())
  const [includeLabor, setIncludeLabor] = useState(false)
  const [priceOverrides, setPriceOverrides] = useState<PriceOverrides>(() =>
    loadLocalPriceBook(),
  )

  const { user } = useAuth()
  const { entitlements } = useEntitlements()
  const uid = user?.uid ?? null
  const syncEnabled = uid !== null && entitlements.sync

  // The overrides live in a ref as well, so a change made a second after
  // another one does not read a stale copy of the book.
  const overridesRef = useRef(priceOverrides)
  const cloudTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(input))
    } catch {
      /* storage can be unavailable in private mode - not fatal */
    }
  }, [input])

  const update = useCallback((patch: Partial<FenceInput>) => {
    setInput((prev) => ({ ...prev, ...patch }))
  }, [])

  const updateLayout = useCallback((patch: Partial<FenceInput['layout']>) => {
    setInput((prev) => ({ ...prev, layout: { ...prev.layout, ...patch } }))
  }, [])

  const applyPreset = useCallback((type: FenceInput['fenceType']) => {
    const preset = presetFor(type)
    setInput((prev) => {
      const next: FenceInput = { ...prev, ...preset.defaults, fenceType: type }
      if (type === 'chain-link') next.heightFt = preset.defaults.heightFt ?? 6
      if (type === 'vinyl') next.spacingFt = preset.defaults.spacingFt ?? 8
      return next
    })
  }, [])

  const setUnits = useCallback((units: FenceInput['units']) => {
    setInput((prev) => ({ ...prev, units }))
  }, [])

  /**
   * Push the book to the cloud, but not on every keystroke.
   *
   * The device copy is written straight away. The cloud copy follows a
   * moment later, once the user stops typing.
   */
  const scheduleCloudSave = useCallback(
    (prices: PriceOverrides) => {
      if (!uid || !syncEnabled) return
      if (cloudTimer.current !== null) window.clearTimeout(cloudTimer.current)
      cloudTimer.current = window.setTimeout(() => {
        void saveCloudPriceBook(uid, prices).catch(() => {
          // The device copy is safe. The cloud copy is pushed again the next
          // time a price changes or the app is opened.
        })
      }, 1200)
    },
    [uid, syncEnabled],
  )

  const applyOverrides = useCallback(
    (next: PriceOverrides) => {
      overridesRef.current = next
      setPriceOverrides(next)
      saveLocalPriceBook(next)
      scheduleCloudSave(next)
    },
    [scheduleCloudSave],
  )

  const setPriceOverride = useCallback(
    (id: string, low: number, high: number) => {
      if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high < low) return
      applyOverrides({
        ...overridesRef.current,
        [id]: { low, high, updatedAt: Date.now() },
      })
    },
    [applyOverrides],
  )

  const clearPriceOverride = useCallback(
    (id: string) => {
      const next = { ...overridesRef.current }
      delete next[id]
      applyOverrides(next)
    },
    [applyOverrides],
  )

  const resetAllOverrides = useCallback(() => {
    applyOverrides({})
  }, [applyOverrides])

  const syncBookNow = useCallback(async () => {
    if (!uid || !syncEnabled) return
    const cloud = await loadCloudPriceBook(uid)
    const local = loadLocalPriceBook()
    const merged = mergeOverrides(local, cloud)
    overridesRef.current = merged
    setPriceOverrides(merged)
    saveLocalPriceBook(merged)
    if (!sameOverrides(cloud, merged)) {
      await saveCloudPriceBook(uid, merged)
    }
  }, [uid, syncEnabled])

  const reloadPriceBookFromStorage = useCallback(() => {
    const next = loadLocalPriceBook()
    overridesRef.current = next
    setPriceOverrides(next)
    scheduleCloudSave(next)
  }, [scheduleCloudSave])

  // Pull the cloud copy in when the account changes, and merge it with the
  // device copy so a price changed on either one survives.
  useEffect(() => {
    if (!uid || !syncEnabled) return
    let cancelled = false
    loadCloudPriceBook(uid)
      .then((cloud) => {
        if (cancelled) return
        const local = loadLocalPriceBook()
        const merged = mergeOverrides(local, cloud)
        overridesRef.current = merged
        setPriceOverrides(merged)
        saveLocalPriceBook(merged)
        if (!sameOverrides(cloud, merged)) scheduleCloudSave(merged)
      })
      .catch(() => {
        // The device copy still works. The cloud copy is not available.
      })
    return () => {
      cancelled = true
    }
  }, [uid, syncEnabled, scheduleCloudSave])

  // A price book that is not being used must not be written to the cloud
  // when the account changes.
  useEffect(() => {
    return () => {
      if (cloudTimer.current !== null) window.clearTimeout(cloudTimer.current)
    }
  }, [])

  const engineOptions: EngineOptions = useMemo(
    // Installed labour comes out of the same price book as the materials, so
    // the user's own rate is used whenever they have set one.
    () => ({ includeLabor, priceOverrides }),
    [includeLabor, priceOverrides],
  )

  const result = useMemo(() => calculate(input, engineOptions), [input, engineOptions])

  const value: CalcContextValue = {
    input,
    result,
    applyPreset,
    update,
    updateLayout,
    setUnits,
    includeLabor,
    setIncludeLabor,
    priceOverrides,
    setPriceOverride,
    clearPriceOverride,
    resetAllOverrides,
    syncBookNow,
    reloadPriceBookFromStorage,
    overrideCount: Object.keys(priceOverrides).length,
  }

  return <CalcContext.Provider value={value}>{children}</CalcContext.Provider>
}

export function useCalc(): CalcContextValue {
  const ctx = useContext(CalcContext)
  if (!ctx) throw new Error('useCalc must be used inside CalcProvider')
  return ctx
}
