import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { Badge, Callout, Card } from '@/components/ui'

const FREE_FEATURES = [
  'Every fence type: wood privacy, wood picket, chain link, vinyl, post and rail',
  'Full material take-off: posts, holes, concrete, rails, boards, panels, hardware',
  'Post hole size and depth with the correct frost line for all 50 states',
  'Metric and imperial, switching the whole app at once',
  'Cost estimate from a dated contractor price guide',
  'Save 3 projects on this device',
  'Print or save the results',
]

const PRO_FEATURES = [
  'Unlimited projects, synced in the cloud across every device',
  'PDF quote with a branded take-off, shareable from the phone',
  'Custom waste allowance per project',
  'Measure a fence from a photo with AI, then confirm before it is used',
  'AI advisor: describe the job in plain English',
  'Your own price book, so the numbers match your supplier',
  'Compare projects side by side',
]

export function ProPage() {
  const { pro, user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const handleBuy = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const native = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
        .Capacitor
      if (native?.isNativePlatform?.()) {
        setMessage('Opening Google Play...')
        // The Android build owns the purchase flow. See src/lib/billing.ts.
        const mod = await import('@/lib/billing')
        await mod.startPurchase(mod.BILLING_PRODUCTS.lifetime)
        setMessage('Purchase started. Your Pro access appears as soon as Google confirms it.')
      } else {
        setMessage(
          'Pro is sold through Google Play, so the purchase happens in the Android app. Download it from Google Play and sign in with the same account.',
        )
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'The purchase could not be started.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {pro ? (
        <Card title="Pro is active">
          <Callout tone="good" title="Everything is unlocked">
            Cloud sync, PDF quotes, custom waste, the photo measurement and the AI advisor are all
            available on this account.
          </Callout>
        </Card>
      ) : (
        <Card title="Fence Planner Pro">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold text-ink-100">$24.99</span>
            <span className="text-sm text-ink-400">one time</span>
            <Badge tone="good">No subscription</Badge>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            The calculator itself stays free and complete. Pro buys the workflow around it: your
            projects, your quotes, and the tools that save you a trip to the yard.
          </p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            onClick={handleBuy}
            disabled={busy}
          >
            {busy ? 'Working...' : 'Unlock Pro'}
          </button>
          {message && (
            <div className="mt-3">
              <Callout tone="info">{message}</Callout>
            </div>
          )}
          {!user && (
            <div className="mt-3">
              <Callout tone="info" title="Sign in first">
                Pro is tied to your account so it works on every device you own.
              </Callout>
            </div>
          )}
        </Card>
      )}

      <Card title="What the free version does">
        <ul className="space-y-2">
          {FREE_FEATURES.map((f) => (
            <li key={f} className="flex gap-2.5 text-sm leading-relaxed text-ink-300">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-meadow-400" />
              {f}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="What Pro adds">
        <ul className="space-y-2">
          {PRO_FEATURES.map((f) => (
            <li key={f} className="flex gap-2.5 text-sm leading-relaxed text-ink-300">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-timber-500" />
              {f}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Why the physics is not behind the paywall">
        <p className="text-sm leading-relaxed text-ink-300">
          Every published fence calculator in this category is free, and the ones with the best
          numbers are the ones people trust. Paying for formulas just invites a free clone. So the
          formulas stay free, and Pro sells the workflow, the saved work and the tools that are
          genuinely hard to copy.
        </p>
      </Card>
    </div>
  )
}
