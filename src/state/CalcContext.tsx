import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { calculate, type EngineOptions, type FenceInput, type FenceResult } from '@/engine'
import { defaultInput, presetFor } from '@/data/presets'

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
  /** Pro-only: custom price overrides keyed by price book id. */
  priceOverrides: Record<string, { low: number; high: number }>
  setPriceOverride: (id: string, low: number, high: number) => void
  clearPriceOverride: (id: string) => void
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
  const [priceOverrides, setPriceOverrides] = useState<
    Record<string, { low: number; high: number }>
  >({})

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

  const setPriceOverride = useCallback((id: string, low: number, high: number) => {
    setPriceOverrides((prev) => ({ ...prev, [id]: { low, high } }))
  }, [])

  const clearPriceOverride = useCallback((id: string) => {
    setPriceOverrides((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])

  const engineOptions: EngineOptions = useMemo(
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
  }

  return <CalcContext.Provider value={value}>{children}</CalcContext.Provider>
}

export function useCalc(): CalcContextValue {
  const ctx = useContext(CalcContext)
  if (!ctx) throw new Error('useCalc must be used inside CalcProvider')
  return ctx
}
