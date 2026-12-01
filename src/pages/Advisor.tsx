import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { buildContext, cloudAdvisor, normaliseAnswer } from '@/lib/ai'
import type { AdvisorAnswer } from '@/lib/ai/types'
import { formatLength, formatMoney, type FenceType } from '@/engine'
import { Badge, Callout, Card } from '@/components/ui'

/**
 * The AI advisor.
 *
 * The contractor describes a job in their own words and the advisor helps
 * them think it through, against the estimate already on screen. Nothing the
 * advisor says is a quote, and nothing is written into the calculator
 * without the contractor asking for it.
 */

interface Turn {
  role: 'user' | 'assistant'
  text: string
  answer?: AdvisorAnswer
}

const STARTERS = [
  '150ft of 6ft privacy fence, the ground slopes.',
  '80ft of 4ft picket with a gate. How many posts?',
  'Replacing 120ft of chain link, sandy soil.',
]

export function AdvisorPage({ onNavigate }: { onNavigate?: (r: 'subscription' | 'account') => void }) {
  const { flavor } = useAuth()
  const { input, result, applyPreset, update, updateLayout } = useCalc()
  const { entitlements, setTier } = useEntitlements()
  const canUseAdvisor = flavor === 'play' && entitlements.cloudAI
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [applied, setApplied] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const send = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || busy || !canUseAdvisor) return

    setBusy(true)
    setError(null)
    setApplied(null)

    const history = turns.map((t) => ({ role: t.role, text: t.text }))
    setTurns((prev) => [...prev, { role: 'user', text: trimmed }])

    try {
      const raw = await cloudAdvisor.ask({
        question: trimmed,
        history,
        context: buildContext(result),
      })
      const answer = normaliseAnswer(raw)
      setTurns((prev) => [...prev, { role: 'assistant', text: answer.answer, answer }])
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'The advisor could not be reached. Check the connection and try again.',
      )
    } finally {
      setBusy(false)
      setText('')
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }

  /**
   * Write the advisor's recommendation into the calculator.
   *
   * It says what it changed, because the run length is one the contractor
   * may have measured with a tape.
   */
  const applyAdvice = (answer: AdvisorAnswer) => {
    const changed: string[] = []

    if (answer.recommendedFenceType) {
      applyPreset(answer.recommendedFenceType as FenceType)
      changed.push('the fence type')
    }
    if (answer.recommendedHeightFt > 0) {
      update({ heightFt: answer.recommendedHeightFt })
      changed.push('the height')
    }
    if (answer.recommendedSpacingFt > 0) {
      update({ spacingFt: answer.recommendedSpacingFt })
      changed.push('the post spacing')
    }
    if (answer.estimatedRunFt > 0) {
      updateLayout({
        segments: input.layout.segments.map((s, i) =>
          i === 0 ? { ...s, lengthFt: answer.estimatedRunFt } : s,
        ),
      })
      changed.push('the run length')
    }

    setApplied(
      changed.length
        ? `Changed ${changed.join(', ')}. Check the estimate before you send it.`
        : 'There was nothing in the answer to apply.',
    )
  }


  return (
    <div className="space-y-3">
      <Card title="AI advisor">
        <div className="space-y-3">
            <p className="text-sm leading-relaxed text-ink-300">
              Describe the job. The advisor reads it against the estimate on screen.
            </p>

          <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              The estimate it is reading
            </p>
            <p className="mt-1 text-sm text-ink-100">
              {formatLength(result.layout.totalRunFt, result.input.units)} of{' '}
              {input.fenceType.replace('-', ' ')} at{' '}
              {formatLength(result.input.heightFt, result.input.units)} high,{' '}
              {result.layout.counts.total} posts, {result.concrete.bags} bags of concrete,{' '}
              {formatMoney(result.cost.totalLow)} to {formatMoney(result.cost.totalHigh)}.
            </p>
          </div>

          {flavor === 'foss' ? (
            <Callout tone="info" title="Unavailable in offline FOSS edition">
              <p>
                The AI advisor requires a cloud AI connection, which is excluded from the 100%
                offline FOSS build. All local estimating, hole schedules, PDF quotes, What-If tables,
                and Compare tools work offline.
              </p>
            </Callout>
          ) : !entitlements.cloudAI && (
            <Callout tone="warn" title="AI Advisor is a Pro feature">
              <p>
                The on-device calculator, hole schedule, PDF quotes, What-If tables, and local
                post counter all stay unlocked on Free.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="switch-pro-preview"
                  onClick={() => setTier('pro')}
                >
                  Try Pro features
                </button>
                {onNavigate && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onNavigate('subscription')}
                  >
                    View plans
                  </button>
                )}
              </div>
            </Callout>
          )}

          {turns.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs text-ink-400">Start with something like:</p>
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={!canUseAdvisor || busy}
                  className="block w-full rounded-xl border border-ink-800 bg-ink-850 px-3 py-2 text-left text-xs leading-relaxed text-ink-300 hover:border-ink-700 disabled:opacity-45"
                  onClick={() => void send(starter)}
                >
                  {starter}
                </button>
              ))}
            </div>
          )}

          {turns.map((turn, i) => (
            <div key={i} className="space-y-2">
              <div
                className={`rounded-xl border px-3 py-2 text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'border-ink-700 bg-ink-800 text-ink-100'
                    : 'border-timber-600/40 bg-timber-500/10 text-ink-100'
                }`}
              >
                {turn.text}
              </div>

              {turn.answer && (
                <div className="space-y-2">
                  {(turn.answer.recommendedFenceType ||
                    turn.answer.recommendedHeightFt > 0 ||
                    turn.answer.recommendedSpacingFt > 0 ||
                    turn.answer.estimatedRunFt > 0) && (
                    <Card
                      title="What it suggests"
                      action={
                        <Badge tone={turn.answer.confidence === 'high' ? 'good' : 'warn'}>
                          {turn.answer.confidence} confidence
                        </Badge>
                      }
                    >
                      <div className="space-y-3">
                        <dl className="space-y-1.5 text-sm">
                          {turn.answer.recommendedFenceType && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">Fence type</dt>
                              <dd className="font-medium text-ink-100">
                                {turn.answer.recommendedFenceType.replace('-', ' ')}
                              </dd>
                            </div>
                          )}
                          {turn.answer.recommendedHeightFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">Height</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {formatLength(turn.answer.recommendedHeightFt, input.units)}
                              </dd>
                            </div>
                          )}
                          {turn.answer.recommendedSpacingFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">Post spacing</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {formatLength(turn.answer.recommendedSpacingFt, input.units)} on centre
                              </dd>
                            </div>
                          )}
                          {turn.answer.estimatedRunFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">Run length</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {formatLength(turn.answer.estimatedRunFt, input.units)}
                              </dd>
                            </div>
                          )}
                        </dl>
                        <button
                          type="button"
                          className="btn btn-primary w-full"
                          onClick={() => applyAdvice(turn.answer as AdvisorAnswer)}
                        >
                          Use this in the calculator
                        </button>
                      </div>
                    </Card>
                  )}

                  {turn.answer.warnings.length > 0 && (
                    <Callout tone="warn" title="Worth checking">
                      <ul className="mt-1 space-y-1">
                        {turn.answer.warnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </Callout>
                  )}

                  {turn.answer.questionsToAsk.length > 0 && (
                    <Callout tone="info" title="Ask the customer">
                      <ul className="mt-1 space-y-1">
                        {turn.answer.questionsToAsk.map((question) => (
                          <li key={question}>{question}</li>
                        ))}
                      </ul>
                    </Callout>
                  )}
                </div>
              )}
            </div>
          ))}

          {applied && <Callout tone="good">{applied}</Callout>}
          {error && <Callout tone="error">{error}</Callout>}

          {busy && (
            <p className="text-xs text-ink-400">Thinking it through...</p>
          )}

          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              void send(text)
            }}
          >
            <div>
              <label className="label" htmlFor="advisor-question">
                Describe the job
              </label>
              <textarea
                id="advisor-question"
                className="field min-h-20"
                disabled={!canUseAdvisor || busy}
                placeholder="150ft of 6ft privacy fence along the back, on a slope."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={!canUseAdvisor || busy || text.trim().length < 10}
            >
              {busy ? 'Thinking it through...' : 'Ask the advisor'}
            </button>
          </form>

          <p className="text-xs leading-relaxed text-ink-400">
            A second opinion, not a quote. Check it against the site.
          </p>
        </div>
      </Card>

      <div ref={bottomRef} />
    </div>
  )
}
