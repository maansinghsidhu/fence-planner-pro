import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { useI18n } from '@/i18n'
import { presetLabel } from '@/i18n/engineDisplay'
import { buildContext, cloudAdvisor, normaliseAnswer } from '@/lib/ai'
import type { AdvisorAnswer } from '@/lib/ai/types'
import { formatLength, formatMoney, type FenceType } from '@/engine'
import { Badge, Callout, Card } from '@/components/ui'

interface Turn {
  role: 'user' | 'assistant'
  text: string
  answer?: AdvisorAnswer
}

export function AdvisorPage({ onNavigate }: { onNavigate?: (r: 'subscription' | 'account') => void }) {
  const { flavor } = useAuth()
  const { input, result, applyPreset, update, updateLayout } = useCalc()
  const { entitlements, setTier } = useEntitlements()
  const { t } = useI18n()
  const canUseAdvisor = flavor === 'play' && entitlements.cloudAI
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [applied, setApplied] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const starters = [t('advisorStarter1'), t('advisorStarter2'), t('advisorStarter3')]

  const send = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || busy || !canUseAdvisor) return

    setBusy(true)
    setError(null)
    setApplied(null)

    const history = turns.map((turn) => ({ role: turn.role, text: turn.text }))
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
      setError(e instanceof Error ? e.message : t('advisorUnreachable'))
    } finally {
      setBusy(false)
      setText('')
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }

  const applyAdvice = (answer: AdvisorAnswer) => {
    const changed: string[] = []

    if (answer.recommendedFenceType) {
      applyPreset(answer.recommendedFenceType as FenceType)
      changed.push(t('advisorFieldType'))
    }
    if (answer.recommendedHeightFt > 0) {
      update({ heightFt: answer.recommendedHeightFt })
      changed.push(t('advisorFieldHeight'))
    }
    if (answer.recommendedSpacingFt > 0) {
      update({ spacingFt: answer.recommendedSpacingFt })
      changed.push(t('advisorFieldSpacing'))
    }
    if (answer.estimatedRunFt > 0) {
      updateLayout({
        segments: input.layout.segments.map((s, i) =>
          i === 0 ? { ...s, lengthFt: answer.estimatedRunFt } : s,
        ),
      })
      changed.push(t('advisorFieldRunLength'))
    }

    setApplied(
      changed.length
        ? t('advisorChangedMsg', { items: changed.join(', ') })
        : t('advisorNothingToApply'),
    )
  }

  return (
    <div className="space-y-3">
      <Card title={t('pageAdvisor')}>
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">{t('advisorSubtitle')}</p>

          <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              {t('advisorReadingHeader')}
            </p>
            <p className="mt-1 text-sm text-ink-100">
              {t('advisorReadingSummary', {
                len: formatLength(result.layout.totalRunFt, result.input.units),
                type: presetLabel(input.fenceType, t),
                height: formatLength(result.input.heightFt, result.input.units),
                posts: result.layout.counts.total,
                bags: result.concrete.bags,
                low: formatMoney(result.cost.totalLow),
                high: formatMoney(result.cost.totalHigh),
              })}
            </p>
          </div>

          {flavor === 'foss' ? (
            <Callout tone="info" title={t('advisorFossTitle')}>
              <p>{t('advisorFossBody')}</p>
            </Callout>
          ) : (
            !entitlements.cloudAI && (
              <Callout tone="warn" title={t('advisorProTitle')}>
                <p>{t('advisorProBody')}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid="switch-pro-preview"
                    onClick={() => setTier('pro')}
                  >
                    {t('tryProFeaturesBtn')}
                  </button>
                  {onNavigate && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => onNavigate('subscription')}
                    >
                      {t('viewPlansBtn')}
                    </button>
                  )}
                </div>
              </Callout>
            )
          )}

          {turns.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs text-ink-400">{t('advisorStartPrompt')}</p>
              {starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={!canUseAdvisor || busy}
                  className="block w-full rounded-xl border border-ink-800 bg-ink-850 px-3 py-2 text-start text-xs leading-relaxed text-ink-300 hover:border-ink-700 disabled:opacity-45"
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
                      title={t('advisorSuggestsTitle')}
                      action={
                        <Badge tone={turn.answer.confidence === 'high' ? 'good' : 'warn'}>
                          {t('confidenceBadge', { level: turn.answer.confidence })}
                        </Badge>
                      }
                    >
                      <div className="space-y-3">
                        <dl className="space-y-1.5 text-sm">
                          {turn.answer.recommendedFenceType && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">{t('fenceTypeTitle')}</dt>
                              <dd className="font-medium text-ink-100">
                                {presetLabel(turn.answer.recommendedFenceType as FenceType, t)}
                              </dd>
                            </div>
                          )}
                          {turn.answer.recommendedHeightFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">{t('embedBasisHeight')}</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {formatLength(turn.answer.recommendedHeightFt, input.units)}
                              </dd>
                            </div>
                          )}
                          {turn.answer.recommendedSpacingFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">{t('postSpacingLabel')}</dt>
                              <dd className="font-medium text-ink-100 tnum">
                                {t('onCentreFmt', {
                                  len: formatLength(turn.answer.recommendedSpacingFt, input.units),
                                })}
                              </dd>
                            </div>
                          )}
                          {turn.answer.estimatedRunFt > 0 && (
                            <div className="flex justify-between gap-4">
                              <dt className="text-ink-400">{t('runLengthLabel')}</dt>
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
                          {t('useInCalculatorBtn')}
                        </button>
                      </div>
                    </Card>
                  )}

                  {turn.answer.warnings.length > 0 && (
                    <Callout tone="warn" title={t('worthCheckingTitle')}>
                      <ul className="mt-1 space-y-1">
                        {turn.answer.warnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </Callout>
                  )}

                  {turn.answer.questionsToAsk.length > 0 && (
                    <Callout tone="info" title={t('askCustomerTitle')}>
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

          {busy && <p className="text-xs text-ink-400">{t('thinkingThrough')}</p>}

          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              void send(text)
            }}
          >
            <div>
              <label className="label" htmlFor="advisor-question">
                {t('describeJobLabel')}
              </label>
              <textarea
                id="advisor-question"
                className="field min-h-20"
                disabled={!canUseAdvisor || busy}
                placeholder={t('describeJobPlaceholder')}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={!canUseAdvisor || busy || text.trim().length < 10}
            >
              {busy ? t('thinkingThrough') : t('askAdvisorBtn')}
            </button>
          </form>

          <p className="text-xs leading-relaxed text-ink-400">{t('advisorDisclaimer')}</p>
        </div>
      </Card>

      <div ref={bottomRef} />
    </div>
  )
}
