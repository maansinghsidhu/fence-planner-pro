import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { Badge, Callout, Card } from '@/components/ui'
import { MockBillingPanel } from '@/components/MockBillingPanel'
import { BILLING_PRODUCTS, isMockBilling, queryProductPricing, startPurchase } from '@/lib/billing'
import { confirmPurchase, listPendingPurchases, restorePro } from '@/lib/purchases'

const FREE_FEATURES = [
  'Every fence type: wood privacy, wood picket, chain link, vinyl, post and rail',
  'Full material take-off: posts, holes, concrete, rails, boards, panels, hardware',
  'Post hole size and depth with the correct frost line for all 50 states',
  'Metric and imperial, switching the whole app at once',
  'Cost estimate from a dated contractor price guide',
  'Save 3 projects on this device',
  'Print the results',
]

const PRO_FEATURES = [
  'Unlimited projects, synced in the cloud across every device',
  'PDF quote with a branded take-off, shareable from the phone',
  'Custom waste allowance per project',
  'Measure a fence from a photo with AI, then confirm before it is used',
  'AI advisor: describe the job in plain English, and ask it follow-ups',
  'Your own price book, including your own labour rate, so the numbers match your supplier',
  'Compare projects side by side',
]

export function ProPage({ onNavigate }: { onNavigate: (r: 'prices' | 'compare' | 'advisor') => void }) {
  const { pro, user, refreshPro } = useAuth()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [tone, setTone] = useState<'info' | 'good' | 'warn' | 'error'>('info')
  const [pending, setPending] = useState(() => listPendingPurchases().length)
  const [playPrice, setPlayPrice] = useState<string | null>(null)

  /**
   * What Pro actually costs.
   *
   * Play prices the product per country, so the price on the phone can
   * differ from the price on the website.
   */
  useEffect(() => {
    let cancelled = false
    queryProductPricing([BILLING_PRODUCTS.lifetime])
      .then((products) => {
        if (cancelled) return
        const product = products.find((p) => p.productId === BILLING_PRODUCTS.lifetime)
        if (product?.price) setPlayPrice(product.price)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const handleBuy = async () => {
    setBusy(true)
    setMessage(null)
    setTone('info')
    try {
      const native = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
        .Capacitor
      // The mock stands in for Play, so the flow runs in the browser too.
      if (!isMockBilling && !native?.isNativePlatform?.()) {
        setMessage(
          'Pro is sold through Google Play, so the purchase happens in the Android app. Download it from Google Play and sign in with the same account.',
        )
        return
      }

      setMessage('Opening Google Play...')
      const purchaseToken = await startPurchase(BILLING_PRODUCTS.lifetime)
      if (!purchaseToken) {
        setTone('warn')
        setMessage('Google Play did not return a purchase. Nothing was charged.')
        return
      }

      setMessage('Checking with Google Play...')
      const outcome = await confirmPurchase(BILLING_PRODUCTS.lifetime, purchaseToken)
      setPending(listPendingPurchases().length)
      setTone(outcome.granted ? 'good' : outcome.pending ? 'warn' : 'error')
      setMessage(outcome.message)
      if (outcome.granted) await refreshPro()
    } catch (e) {
      setTone('error')
      setMessage(e instanceof Error ? e.message : 'The purchase could not be started.')
    } finally {
      setBusy(false)
    }
  }

  const handleRestore = async () => {
    setBusy(true)
    setMessage(null)
    setTone('info')
    try {
      const outcome = await restorePro()
      setPending(outcome.pending)
      if (outcome.granted) {
        await refreshPro()
        setTone('good')
      } else {
        setTone(outcome.noPlay ? 'info' : 'warn')
      }
      setMessage(outcome.message)
    } catch (e) {
      setTone('error')
      setMessage(e instanceof Error ? e.message : 'The purchase could not be restored.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {isMockBilling && <MockBillingPanel />}

      {pro ? (
        <Card title="Pro is active">
          <Callout tone="good" title="Everything is unlocked">
            Cloud sync, PDF quotes, custom waste, the photo measurement and the AI advisor are all
            available on this account.
          </Callout>
          <button
            type="button"
            className="btn btn-ghost mt-3 w-full"
            onClick={() => onNavigate('prices')}
          >
            Your price book
          </button>
          <button
            type="button"
            className="btn btn-ghost mt-2 w-full"
            onClick={() => onNavigate('compare')}
          >
            Compare projects
          </button>
          <button
            type="button"
            className="btn btn-ghost mt-2 w-full"
            onClick={() => onNavigate('advisor')}
          >
            Ask the AI advisor
          </button>
        </Card>
      ) : (
        <Card title="Fence Planner Pro">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold text-ink-100">{playPrice ?? '$24.99'}</span>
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
          <button
            type="button"
            className="btn btn-ghost mt-2 w-full"
            onClick={handleRestore}
            disabled={busy}
          >
            Restore a purchase
          </button>
          {message && (
            <div className="mt-3">
              <Callout tone={tone}>{message}</Callout>
            </div>
          )}
          {pending > 0 && (
            <div className="mt-3">
              <Callout tone="warn" title="Waiting for Google Play">
                A purchase has not been confirmed yet. It will be checked again the next time you
                open the app. Nothing has been lost.
              </Callout>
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
