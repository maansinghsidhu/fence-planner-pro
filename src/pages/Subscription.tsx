import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { usePreferences } from '@/state/PreferencesContext'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import type { Route } from '@/lib/router'
import { BrandHero } from '@/components/BrandHero'
import { Badge, Callout, Card } from '@/components/ui'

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
  const { t } = useI18n()
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly' | 'lifetime'>('yearly')
  const [notice, setNotice] = useState<string | null>(null)

  const featureRows = [
    { feature: t('subFeat1'), free: t('includedVal'), pro: t('includedVal') },
    { feature: t('subFeat2'), free: t('includedVal'), pro: t('includedVal') },
    { feature: t('subFeat3'), free: t('includedVal'), pro: t('includedVal') },
    { feature: t('subFeat4'), free: t('includedVal'), pro: t('includedVal') },
    { feature: t('subFeat5'), free: t('includedVal'), pro: t('includedVal') },
    { feature: t('subFeat6'), free: t('includedVal'), pro: t('includedVal') },
    { feature: t('subFeat7'), free: t('deviceOnlyVal'), pro: t('includedVal') },
    { feature: t('subFeat8'), free: t('lockedVal'), pro: t('includedVal') },
    { feature: t('subFeat9'), free: t('lockedVal'), pro: t('includedVal') },
  ]

  const plans = [
    {
      id: 'monthly' as const,
      name: t('planMonthly'),
      price: '$4.99',
      cadence: t('perMonth'),
      note: t('planMonthlyNote'),
    },
    {
      id: 'yearly' as const,
      name: t('planYearly'),
      price: '$34.99',
      cadence: t('perYear'),
      badge: t('save42Badge'),
      note: t('planYearlyNote'),
    },
    {
      id: 'lifetime' as const,
      name: t('planLifetime'),
      price: '$69.99',
      cadence: t('oneTime'),
      note: t('planLifetimeNote'),
    },
  ]

  const handleUpgrade = () => {
    triggerHaptic(hapticsEnabled)
    setNotice(t('subUpgradeNotice'))
  }

  const handleRestore = () => {
    triggerHaptic(hapticsEnabled)
    setNotice(t('subRestoreNotice'))
  }

  if (flavor === 'foss') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <BrandHero
          eyebrow={t('subFossEyebrow')}
          title={t('subFossTitle')}
          subtitle={t('subFossSub')}
          badge={<Badge tone="good">{t('subFossBadge')}</Badge>}
        />
        <Card title={t('includedInFossTitle')}>
          <ul className="space-y-2 text-sm text-ink-200">
            {featureRows.slice(0, 6).map((row) => (
              <li
                key={row.feature}
                className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2 last:border-0 last:pb-0"
              >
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
            {t('backToSettingsBtn')}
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
          {t('backToSettingsArrow')}
        </button>
        <Badge tone={tier === 'pro' ? 'good' : 'neutral'}>
          {t('currentPlanLabel', { plan: tier === 'pro' ? t('tierPro') : t('tierFree') })}
        </Badge>
      </div>

      <BrandHero
        eyebrow={t('appNameFull')}
        title={tier === 'pro' ? t('proPlanActiveTitle') : t('upgradeToProTitle')}
        subtitle={t('subPlayHeroSub')}
        badge={
          <Badge tone={tier === 'pro' ? 'good' : 'neutral'}>
            {tier === 'pro' ? t('tierPro') : t('tierFree')}
          </Badge>
        }
      />

      <Card title={t('choosePlanTitle')}>
        <div className="space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {plans.map((plan) => {
              const active = selectedPlan === plan.id
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic(hapticsEnabled)
                    setSelectedPlan(plan.id)
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-start transition-colors ${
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
                      <span className="ms-1 text-xs font-normal text-ink-400">{plan.cadence}</span>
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
              ? t('proPlanActiveTitle')
              : t('continueWithPlanBtn', {
                  plan: plans.find((p) => p.id === selectedPlan)?.name ?? selectedPlan,
                })}
          </button>

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={handleRestore}
            >
              {t('restorePurchasesBtn')}
            </button>
            <a
              href="https://play.google.com/store/account/subscriptions"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              {t('manageSubscriptionBtn')}
            </a>
          </div>

          {notice && <Callout tone="info">{notice}</Callout>}
        </div>
      </Card>

      <Card title={t('freeVsProTitle')}>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-ink-800 text-ink-400">
                <th className="pb-2 pe-3 font-semibold">{t('featureCol')}</th>
                <th className="pb-2 pe-3 font-semibold">{t('tierFree')}</th>
                <th className="pb-2 font-semibold text-timber-400">{t('tierPro')}</th>
              </tr>
            </thead>
            <tbody>
              {featureRows.map((row) => (
                <tr key={row.feature} className="border-b border-[var(--border-subtle)] last:border-0">
                  <td className="py-2.5 pe-3 text-ink-200">{row.feature}</td>
                  <td className="py-2.5 pe-3 text-ink-400">{row.free}</td>
                  <td className="py-2.5 font-semibold text-meadow-400">{row.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-4 pb-2 text-xs text-ink-400">
        <button
          type="button"
          className="min-h-11 px-3 underline hover:text-ink-200"
          onClick={() => onOpenLegal('terms')}
        >
          {t('legalTermsTitle')}
        </button>
        <button
          type="button"
          className="min-h-11 px-3 underline hover:text-ink-200"
          onClick={() => onOpenLegal('privacy')}
        >
          {t('legalPrivacyTitle')}
        </button>
      </div>
    </div>
  )
}
