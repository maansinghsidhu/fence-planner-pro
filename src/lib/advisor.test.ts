import { describe, expect, it, vi } from 'vitest'

// The advisor's helpers do not talk to Firebase, so the SDK is stubbed out
// rather than pulled into the test.
vi.mock('@/firebase', () => ({ functions: {} }))

const { buildContext, capHistory, normaliseAnswer } = await import('@/lib/advisor')
type AdvisorAnswer = import('@/lib/advisor').AdvisorAnswer
const { calculate } = await import('@/engine')
const { defaultInput } = await import('@/data/presets')

const result = calculate(defaultInput())

describe('the estimate the advisor reads', () => {
  it('carries the numbers the advisor needs', () => {
    const context = buildContext(result)

    expect(context.fenceType).toBe(result.input.fenceType)
    expect(context.heightFt).toBe(result.input.heightFt)
    expect(context.spacingFt).toBe(result.input.spacingFt)
    expect(context.runFt).toBe(result.layout.totalRunFt)
    expect(context.posts).toBe(result.layout.counts.total)
    expect(context.bags).toBe(result.concrete.bags)
    expect(context.costLow).toBe(result.cost.totalLow)
    expect(context.costHigh).toBe(result.cost.totalHigh)
  })
})

describe('keeping the conversation short', () => {
  const history = Array.from({ length: 20 }, (_, i) => ({
    role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
    text: `turn ${i}`,
  }))

  it('keeps the last turns', () => {
    const capped = capHistory(history)
    expect(capped.length).toBeLessThanOrEqual(12)
    expect(capped[capped.length - 1].text).toBe('turn 19')
  })

  it('starts on the user, so the model can follow it', () => {
    const capped = capHistory(history)
    expect(capped[0].role).toBe('user')
  })

  it('leaves a short conversation alone', () => {
    const short = [history[0], history[1]]
    expect(capHistory(short)).toEqual(short)
  })
})

describe('reading the answer', () => {
  it('keeps a sensible recommendation', () => {
    const answer = normaliseAnswer({
      answer: '  Six foot privacy fence is right here.  ',
      recommendedFenceType: 'wood-privacy',
      recommendedHeightFt: 6,
      recommendedSpacingFt: 8,
      estimatedRunFt: 150,
      warnings: ['The slope changes the post lengths'],
      questionsToAsk: ['Where is the boundary?'],
      confidence: 'high',
    })

    expect(answer.answer).toBe('Six foot privacy fence is right here.')
    expect(answer.recommendedFenceType).toBe('wood-privacy')
    expect(answer.recommendedHeightFt).toBe(6)
    expect(answer.warnings).toEqual(['The slope changes the post lengths'])
    expect(answer.confidence).toBe('high')
  })

  it('refuses a height no fence has', () => {
    expect(normaliseAnswer({ recommendedHeightFt: 40 }).recommendedHeightFt).toBe(0)
    expect(normaliseAnswer({ recommendedHeightFt: 1 }).recommendedHeightFt).toBe(0)
    expect(normaliseAnswer({ recommendedHeightFt: 8 }).recommendedHeightFt).toBe(8)
  })

  it('refuses a spacing that makes no sense', () => {
    expect(normaliseAnswer({ recommendedSpacingFt: 30 }).recommendedSpacingFt).toBe(0)
    expect(normaliseAnswer({ recommendedSpacingFt: 0 }).recommendedSpacingFt).toBe(0)
  })

  it('drops a fence type it does not know', () => {
    expect(normaliseAnswer({ recommendedFenceType: 'palisade' }).recommendedFenceType).toBe('')
    expect(normaliseAnswer({ recommendedFenceType: 'rail' }).recommendedFenceType).toBe('rail')
  })

  it('takes a missing answer as not sure', () => {
    const answer = normaliseAnswer({})

    expect(answer.recommendedHeightFt).toBe(0)
    expect(answer.recommendedSpacingFt).toBe(0)
    expect(answer.estimatedRunFt).toBe(0)
    expect(answer.warnings).toEqual([])
    expect(answer.questionsToAsk).toEqual([])
    expect(answer.confidence).toBe('low')
    expect(answer.answer).toMatch(/did not give an answer/i)
  })

  it('keeps only the words in the lists', () => {
    // A model can put anything in a list, so the rubbish has to be dropped
    // rather than trusted.
    const answer = normaliseAnswer({
      warnings: ['a real warning', 42, '', null],
      questionsToAsk: ['a real question'],
    } as unknown as Partial<AdvisorAnswer>)

    expect(answer.warnings).toEqual(['a real warning'])
    expect(answer.questionsToAsk).toEqual(['a real question'])
  })
})
