import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  entitlementsForTier,
  readStoredTierPreview,
  writeStoredTierPreview,
  type Entitlements,
  type TierPreview,
} from '@/lib/entitlements'

export interface EntitlementContextValue {
  tier: TierPreview
  entitlements: Entitlements
  setTier: (tier: TierPreview) => void
}

const EntitlementContext = createContext<EntitlementContextValue | null>(null)

export function EntitlementProvider({ children }: { children: ReactNode }) {
  const [tier, setTierState] = useState<TierPreview>(() => readStoredTierPreview())

  const setTier = useCallback((next: TierPreview) => {
    writeStoredTierPreview(next)
    setTierState(next)
  }, [])

  const value = useMemo<EntitlementContextValue>(
    () => ({
      tier,
      entitlements: entitlementsForTier(tier),
      setTier,
    }),
    [tier, setTier],
  )

  return <EntitlementContext.Provider value={value}>{children}</EntitlementContext.Provider>
}

export function useEntitlements(): EntitlementContextValue {
  const ctx = useContext(EntitlementContext)
  if (!ctx) throw new Error('useEntitlements must be used inside EntitlementProvider')
  return ctx
}
