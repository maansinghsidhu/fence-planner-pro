import { MOCK_OUTCOMES, mockState } from '@/lib/billing/mock'
import { MOCK_VERIFICATION } from '@/lib/devFlags'

/**
 * The panel that drives the mocked billing service.
 *
 * It is only ever rendered when the mock is in use, so it is not in a
 * release build at all. The outcome buttons are there so every branch of
 * the purchase flow can be walked through without a rebuild.
 */
export function MockBillingPanel() {
  return (
    <div className="rounded-xl border border-timber-600/40 bg-timber-500/10 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-timber-400">
        Mock billing
      </p>
      <p className="mt-1 text-xs leading-relaxed text-ink-300">
        Google Play is not being called.{' '}
        {MOCK_VERIFICATION
          ? 'The server is faked too, so a purchase really does unlock Pro here.'
          : 'The server still checks the purchase with Google, so Pro stays locked.'}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {MOCK_OUTCOMES.map((outcome) => {
          const on = mockState.outcome === outcome.value
          return (
            <button
              key={outcome.value}
              type="button"
              aria-pressed={on}
              onClick={() => {
                mockState.outcome = outcome.value
              }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                on
                  ? 'border-timber-600/60 bg-timber-500/20 text-timber-400'
                  : 'border-ink-700 bg-ink-850 text-ink-400 hover:border-ink-600'
              }`}
            >
              {outcome.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
