import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { askAdvisor, buildContext, normaliseAnswer } from '@/lib/advisor'
import type { AdvisorAnswer } from '@/lib/advisor'
import { formatLength, formatMoney, type FenceType } from '@/engine'
import { Badge, Callout, Card, LockChip } from '@/components/ui'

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
  'I need to fence the back of the house, about 150 feet, 6 foot privacy fence, and the ground slopes down towards the fence.',
  'The customer wants a 4 foot picket fence across the front, 80 feet, with a gate. How many posts, and do they need concrete?',
  'Replacing a chain link fence 120 feet long, 6 feet high, and the soil is sandy.',
]

export function AdvisorPage({ onNavigate }: { onNavigate: (r: 'pro' | 'calculator') => void }) {
  const { pro } = useAuth()
  const { input, result, applyPreset, update, updateLayout } = useCalc()
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [applied, setApplied] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const send = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || busy) return

    setBusy(true)
    setError(null)
    setApplied(null)

    const history = turns.map((t) => ({ role: t.role, text: t.text }))
    setTurns((prev) => [...prev, { role: 'user', text: trimmed }])

    try {
      const res = await askAdvisor(trimmed, history, buildContext(result))
      const answer = normaliseAnswer(res.data)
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

  if (!pro) {
    return (
      <Card title="AI advisor">
        <div className="space-y-3">
          <Callout tone="info" title="A Pro feature">
            Describe the job in your own words and the advisor helps you think it through: what
            the estimate says, what might change it, and what to ask the customer before you
            order.
          </Callout>
          <button type="button" className="btn btn-primary w-full" onClick={() => onNavigate('pro')}>
            Unlock Pro
            <LockChip label="" />
          </button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card title="AI advisor">
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">
            Describe the job in your own words. The advisor reads it against the estimate on your
            screen and helps you think it through. It is not a quote, and nothing changes until you
            ask for it.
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

          {turns.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs text-ink-400">Start with something like:</p>
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  className="block w-full rounded-xl border border-ink-800 bg-ink-850 px-3 py-2 text-left text-xs leading-relaxed text-ink-300 hover:border-ink-700"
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
                                {turn.answer.recommendedHeightFt} ft
                              </dd>
                            </div>
                          )}
                          {turn.answer.recommendedSpacingFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">Post spacing</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {turn.answer.recommendedSpacingFt} ft on centre
                              </dd>
                            </div>
                          )}
                          {turn.answer.estimatedRunFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">Run length</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {turn.answer.estimatedRunFt} ft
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
            <p className="text-xs text-ink-400">Thinking about it...</p>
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
                placeholder="150 feet of 6ft privacy fence along the back, the ground slopes, and there is a gate at the far end..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={busy || text.trim().length < 10}
            >
              {busy ? 'Thinking...' : 'Ask the advisor'}
            </button>
          </form>

          <p className="text-xs leading-relaxed text-ink-400">
            The advisor is a second opinion, not a quote. Check anything it says against your own
            judgement and the site.
          </p>
        </div>
      </Card>

      <div ref={bottomRef} />
    </div>
  )
}
