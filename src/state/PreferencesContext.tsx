import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeMode = 'dark' | 'light' | 'system'

export interface PreferencesContextValue {
  theme: ThemeMode
  resolvedTheme: 'dark' | 'light'
  setTheme: (theme: ThemeMode) => void
  hapticsEnabled: boolean
  setHapticsEnabled: (enabled: boolean) => void
  lastSyncedAt: number | null
  recordSynced: (timestamp?: number) => void
  resetPreferences: () => void
}

const THEME_KEY = 'fpp.theme.v1'
const HAPTICS_KEY = 'fpp.haptics.v1'
const LAST_SYNC_KEY = 'fpp.lastSyncedAt.v1'

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

function readTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY)
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw
  } catch {
    /* ignore */
  }
  return 'dark'
}

function readHaptics(): boolean {
  try {
    return localStorage.getItem(HAPTICS_KEY) !== 'false'
  } catch {
    return true
  }
}

function readLastSync(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  } catch {
    return null
  }
}

function getSystemTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'dark'
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => readTheme())
  const [systemTheme, setSystemTheme] = useState<'dark' | 'light'>(() => getSystemTheme())
  const [hapticsEnabled, setHapticsState] = useState<boolean>(() => readHaptics())
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => readLastSync())

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => setSystemTheme(mq.matches ? 'light' : 'dark')
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  const resolvedTheme: 'dark' | 'light' = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(resolvedTheme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'light' ? '#f6f4ee' : '#0b0d10')
    }
  }, [resolvedTheme])

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  const setHapticsEnabled = useCallback((enabled: boolean) => {
    setHapticsState(enabled)
    try {
      localStorage.setItem(HAPTICS_KEY, String(enabled))
    } catch {
      /* ignore */
    }
  }, [])

  const recordSynced = useCallback((timestamp = Date.now()) => {
    setLastSyncedAt(timestamp)
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(timestamp))
    } catch {
      /* ignore */
    }
  }, [])

  const resetPreferences = useCallback(() => {
    setThemeState('dark')
    setHapticsState(true)
    try {
      localStorage.removeItem(THEME_KEY)
      localStorage.removeItem(HAPTICS_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      hapticsEnabled,
      setHapticsEnabled,
      lastSyncedAt,
      recordSynced,
      resetPreferences,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      hapticsEnabled,
      setHapticsEnabled,
      lastSyncedAt,
      recordSynced,
      resetPreferences,
    ],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider')
  return ctx
}
