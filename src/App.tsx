import { useEffect, useState } from 'react'
import { useHashRoute, type Route } from '@/lib/router'
import { useCalc } from '@/state/CalcContext'
import { useAuth } from '@/auth/AuthContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { formatLength, formatMoney } from '@/engine'
import { InputPanel } from '@/components/InputPanel'
import { Results } from '@/components/Results'
import { CalculatorPage, ProjectsPage } from '@/pages/Calculator'
import { AdvisorPage } from '@/pages/Advisor'
import { ComparePage } from '@/pages/Compare'
import { PriceBookPage } from '@/pages/PriceBook'
import { WhatIfPage } from '@/pages/WhatIf'
import { AccountPage } from '@/pages/Account'
import { CameraAssistPage } from '@/pages/CameraAssist'
import { Badge } from '@/components/ui'

const TABS: { route: Route; label: string; icon: string }[] = [
  {
    route: 'calculator',
    label: 'Calculate',
    icon: 'M3 17h4v4H3v-4Zm6-8h4v12H9V9Zm6-6h4v18h-4V3Z',
  },
  {
    route: 'projects',
    label: 'Projects',
    icon: 'M3 5h18v4H3V5Zm0 6h18v8H3v-8Z',
  },
  {
    route: 'camera',
    label: 'Measure',
    icon: 'M4 6h4l2-2h4l2 2h4v13H4V6Zm8 3.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  },
  {
    route: 'account',
    label: 'Account',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5Z',
  },
]

/**
 * The name of every screen, including the ones that are not tabs.
 *
 * The price book is reached from a button rather than the navigation, so it
 * has no tab of its own, but a screen reader still needs to say where it is.
 */
const PAGE_TITLES: Record<Route, string> = {
  calculator: 'Calculate',
  projects: 'Projects',
  compare: 'Compare projects',
  prices: 'Your price book',
  whatif: 'What if',
  advisor: 'AI advisor',
  account: 'Account',
  camera: 'Measure',
}

export default function App() {
  const [route, navigate] = useHashRoute()
  const { input, setUnits, result } = useCalc()
  const { user } = useAuth()
  const { tier } = useEntitlements()
  const [showResults, setShowResults] = useState(false)
  const [shownRoute, setShownRoute] = useState(route)

  // Reset the mobile results panel when the route changes. Adjusting state
  // during render is React's documented pattern for reacting to a change, and
  // it avoids the extra render pass an effect would cost.
  if (route !== shownRoute) {
    setShownRoute(route)
    setShowResults(false)
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route])

  return (
    <div className="min-h-dvh bg-ink-950">
      {/* header */}
      <header className="no-print sticky top-0 z-30 border-b border-ink-800 bg-ink-950/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate('calculator')}
            className="flex items-center gap-2 text-left"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-timber-500 text-[#1a1206]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 10h2v10H3V10Zm4-4h2v14H7V6Zm4-3h2v17h-2V3Zm4 5h2v12h-2V8Zm4 3h2v9h-2v-9Z" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold text-ink-100">Fence Planner</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-timber-500">
                Pro
              </span>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-ink-700 bg-ink-850 p-0.5">
              {(['imperial', 'metric'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnits(u)}
                  aria-pressed={input.units === u}
                  data-testid={u === 'imperial' ? 'unit-imperial' : 'unit-metric'}
                  className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                    input.units === u
                      ? 'bg-ink-700 text-ink-100'
                      : 'text-ink-400 hover:text-ink-200'
                  }`}
                >
                  {u === 'imperial' ? 'ft/in' : 'm/mm'}
                </button>
              ))}
            </div>

            {tier === 'free' && <Badge tone="neutral">Free preview</Badge>}
            {user && (
              <span className="hidden sm:inline-flex">
                <Badge tone="neutral">{user.email}</Badge>
              </span>
            )}

            {/* desktop nav */}
            <nav className="hidden items-center gap-1 md:flex">
              {TABS.map((t) => (
                <button
                  key={t.route}
                  type="button"
                  onClick={() => navigate(t.route)}
                  aria-current={route === t.route ? 'page' : undefined}
                  data-testid={`nav-${t.route}`}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    route === t.route
                      ? 'bg-ink-800 text-ink-100'
                      : 'text-ink-400 hover:text-ink-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* content */}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 md:pb-12">
        {route === 'calculator' && (
          <>
            <div className="no-print sticky top-[calc(3.65rem+env(safe-area-inset-top))] z-20 mb-3 lg:hidden">
              <button
                type="button"
                onClick={() => setShowResults((v) => !v)}
                data-testid="mobile-kpi-pill"
                className="flex w-full items-center justify-between gap-2 rounded-full border border-timber-500/45 bg-ink-900/95 px-3.5 py-2 text-xs shadow-lg backdrop-blur"
              >
                <span className="flex min-w-0 items-center gap-2 font-semibold text-ink-100 tnum">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-timber-400" />
                  <span>{result.layout.counts.total} posts</span>
                  <span className="text-ink-600">•</span>
                  <span className="truncate text-ink-300">
                    {formatLength(result.layout.totalRunFt, input.units)}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-timber-400 tnum">
                  {formatMoney(result.cost.materialsLow)}–{formatMoney(result.cost.materialsHigh)}
                </span>
              </button>
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
              <div className="space-y-3">
                <InputPanel onNavigate={(r) => navigate(r as Route)} />
              </div>
              <div className="space-y-3">
                {/* mobile results toggle */}
                <button
                  type="button"
                  className="btn btn-primary no-print w-full lg:hidden"
                  data-testid="toggle-results"
                  onClick={() => setShowResults((v) => !v)}
                >
                  {showResults ? 'Hide results' : `Show results (${result.layout.counts.total} posts)`}
                </button>
                <div className={showResults ? 'block' : 'hidden lg:block'}>
                  <Results result={result} />
                </div>
                <CalculatorPage onNavigate={(r) => navigate(r as Route)} />
              </div>
            </div>
          </>
        )}

        {route === 'projects' && <ProjectsPage onNavigate={(r) => navigate(r as Route)} />}
        {route === 'compare' && <ComparePage onNavigate={(r) => navigate(r as Route)} />}
        {route === 'prices' && <PriceBookPage />}
        {route === 'whatif' && <WhatIfPage />}
        {route === 'advisor' && <AdvisorPage />}
        {route === 'account' && <AccountPage />}
        {route === 'camera' && <CameraAssistPage onNavigate={(r) => navigate(r as Route)} />}
      </main>

      {/* mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink-800 bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-4">
          {TABS.map((t) => {
            const active = route === t.route
            return (
              <button
                key={t.route}
                type="button"
                onClick={() => navigate(t.route)}
                aria-current={active ? 'page' : undefined}
                data-testid={`nav-mobile-${t.route}`}
                className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-timber-400' : 'text-ink-400'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={t.icon} />
                </svg>
                {t.label}
              </button>
            )
          })}
        </div>
      </nav>

      {/* The name of the app, and the screen, for screen readers. */}
      <h1 className="sr-only">Fence Planner Pro</h1>
      <span className="sr-only">{PAGE_TITLES[route]}</span>
    </div>
  )
}
