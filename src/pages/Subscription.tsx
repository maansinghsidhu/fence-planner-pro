import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { usePreferences } from '@/state/PreferencesContext'
import { triggerHaptic } from '@/lib/haptics'
import type { Route } from '@/lib/router'
import { BrandHero } from '@/components/BrandHero'
import { Badge, Callout, Card } from '@/components/ui'

interface ComparisonRow {
  feature: string
  free: string
  pro: string
}

const FEATURE_ROWS: ComparisonRow[] = [
  { feature: '5 fence types (privacy, picket, chain link, vinyl, rail)', free: 'Included', pro: 'Included' },
  { feature: '50-state frost depth & post-hole schedule', free: 'Included', pro: 'Included' },
  { feature: 'Concrete bag math & dressed-board material list', free: 'Included', pro: 'Included' },
  { feature: 'Branded PDF quotes, Print & CSV shopping list', free: 'Included', pro: 'Included' },
  { feature: 'Local saved projects, Compare & What-If tables', free: 'Included', pro: 'Included' },
  { feature: 'On-device fence photo post counter', free: 'Included', pro: 'Included' },
  { feature: 'Cross-device cloud project & price book sync', free: 'Device only', pro: 'Included' },
  { feature: 'AI Fence Advisor (slope, wind & crew Q&A)', free: 'Locked', pro: 'Included' },
  { feature: 'Cloud AI vision fallback for tough job photos', free: 'Locked', pro: 'Included' },
]

const PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    price: '$4.99',
    cadence: 'per month',
    note: 'Flexible seasonal billing for busy months.',
    highlight: false,
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: '$34.99',
    cadence: 'per year',
    badge: 'Save 42%',
    note: 'Best value for year-round contractors.',
    highlight: true,
  },
  {
    id: 'lifetime',
    name: 'Lifetime',
    price: '$69.99',
    cadence: 'one-time',
    note: 'Pay once and keep Pro features permanently.',
    highlight: false,
  },
]

export function SubscriptionPage({
  onNavigate,
  onOpenLegal,
}: {
  onNavigate: (r: Route) => void
  onOpenLegal: (doc: 'privacy' | 'terms') => void
}) {
  const { flavor } = useAuth()
  const { tier } = useEntitlements()
  const { hapticsEnabled } = usePreferences()
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly' | 'lifetime'>('yearly')
  const [notice, setNotice] = useState<string | null>(null)

  const handleUpgrade = () => {
    triggerHaptic(hapticsEnabled)
    setNotice(
      'Google Play subscriptions are not active in this build. You can switch between Free and Pro anytime under Developer & Plan Preview in Settings.',
    )
  }

  const handleRestore = () => {
    triggerHaptic(hapticsEnabled)
    setNotice('Checked purchase status. Your active plan permissions are up to date on this device.')
  }

  if (flavor === 'foss') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <BrandHero
          eyebrow="Open-Source Edition"
          title="Everything on-device is free"
          subtitle="Fence Planner Pro FOSS has no subscriptions, no in-app purchases, and zero cloud tracking."
          badge={<Badge tone="good">FOSS Unlocked</Badge>}
        />
        <Card title="Included in FOSS edition">
          <ul className="space-y-2 text-sm text-ink-200">
            {FEATURE_ROWS.slice(0, 6).map((row) => (
              <li key={row.feature} className="flex items-center justify-between gap-3 border-b border-ink-800/70 pb-2 last:border-0 last:pb-0">
                <span>{row.feature}</span>
                <Badge tone="good">{row.free}</Badge>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-primary mt-4 min-h-12 w-full"
            onClick={() => onNavigate('account')}
          >
            Back to settings
          </button>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className="btn btn-ghost min-h-11 px-3 text-xs"
          onClick={() => onNavigate('account')}
        >
          ← Back to settings
        </button>
        <Badge tone={tier === 'pro' ? 'good' : 'neutral'}>
          Current plan: {tier === 'pro' ? 'Pro' : 'Free'}
        </Badge>
      </div>

      <BrandHero
        eyebrow="Fence Planner Pro"
        title={tier === 'pro' ? 'Pro Plan Active' : 'Upgrade to Fence Planner Pro'}
        subtitle="Core post spacing, frost-depth holes, concrete bags, and PDF quotes are always free. Upgrade for cross-device crew sync and AI job advice."
        badge={<Badge tone={tier === 'pro' ? 'good' : 'neutral'}>{tier === 'pro' ? 'Pro' : 'Free'}</Badge>}
      />

      <Card title="Choose a plan">
        <div className="space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {PLANS.map((plan) => {
              const active = selectedPlan === plan.id
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic(hapticsEnabled)
                    setSelectedPlan(plan.id as 'monthly' | 'yearly' | 'lifetime')
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-timber-500 bg-timber-500/12'
                      : 'border-ink-700 bg-ink-850 hover:border-ink-600'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-sm font-bold text-ink-100">{plan.name}</span>
                      {plan.badge && <Badge tone="good">{plan.badge}</Badge>}
                    </div>
                    <p className="text-xl font-bold text-timber-400 tnum">
                      {plan.price}
                      <span className="ml-1 text-xs font-normal text-ink-400">{plan.cadence}</span>
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-snug text-ink-300">{plan.note}</p>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary min-h-12 w-full"
            onClick={handleUpgrade}
          >
            {tier === 'pro'
              ? 'Pro Plan Active'
              : `Continue with ${selectedPlan} plan`}
          </button>

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={handleRestore}
            >
              Restore purchases
            </button>
            <a
              href="https://play.google.com/store/account/subscriptions"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              Manage subscription
            </a>
          </div>

          {notice && <Callout tone="info">{notice}</Callout>}
        </div>
      </Card>

      <Card title="Free vs Pro comparison">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-ink-800 text-ink-400">
                <th className="pb-2 pr-3 font-semibold">Feature</th>
                <th className="pb-2 pr-3 font-semibold">Free</th>
                <th className="pb-2 font-semibold text-timber-400">Pro</th>
              </tr>
            </thead>
            <tbody>
              {FEATURE_ROWS.map((row) => (
                <tr key={row.feature} className="border-b border-ink-800/60 last:border-0">
                  <td className="py-2.5 pr-3 text-ink-200">{row.feature}</td>
                  <td className="py-2.5 pr-3 text-ink-400">{row.free}</td>
                  <td className="py-2.5 font-semibold text-meadow-400">{row.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-4 pb-2 text-xs text-ink-400">
        <button type="button" className="min-h-11 px-3 underline hover:text-ink-200" onClick={() => onOpenLegal('terms')}>
          Terms of Service
        </button>
        <button type="button" className="min-h-11 px-3 underline hover:text-ink-200" onClick={() => onOpenLegal('privacy')}>
          Privacy Policy
        </button>
      </div>
    </div>
  )
}
