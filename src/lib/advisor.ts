import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import type { FenceResult } from '@/engine'

/**
 * The AI advisor, on the client.
 *
 * The contractor describes a job in their own words and the advisor helps
 * them think it through, against the estimate already on screen.
 */

export interface AdvisorMessage {
  role: 'user' | 'assistant'
  text: string
}

/** The estimate the contractor has on screen when they ask. */
export interface AdvisorContext {
  fenceType: string
  heightFt: number
  spacingFt: number
  runFt: number
  posts: number
  bags: number
  costLow: number
  costHigh: number
  units: string
}

export interface AdvisorAnswer {
  answer: string
  recommendedFenceType: string
  recommendedHeightFt: number
  recommendedSpacingFt: number
  estimatedRunFt: number
  warnings: string[]
  questionsToAsk: string[]
  confidence: 'low' | 'medium' | 'high'
}

const FENCE_TYPES = ['wood-privacy', 'wood-picket', 'chain-link', 'vinyl', 'rail']

/** How many turns of the conversation are sent to the model. */
export const MAX_HISTORY = 12

/** The estimate as the advisor reads it. */
export function buildContext(result: FenceResult): AdvisorContext {
  return {
    fenceType: result.input.fenceType,
    heightFt: result.input.heightFt,
    spacingFt: result.input.spacingFt,
    runFt: result.layout.totalRunFt,
    posts: result.layout.counts.total,
    bags: result.concrete.bags,
    costLow: result.cost.totalLow,
    costHigh: result.cost.totalHigh,
    units: result.input.units,
  }
}

/**
 * Keep the conversation to the turns that matter.
 *
 * A long chat costs more with every turn, so the old turns are dropped. The
 * conversation always starts on the user's turn, because a conversation
 * that opens with an answer is one the model cannot follow.
 */
export function capHistory(history: AdvisorMessage[], max = MAX_HISTORY): AdvisorMessage[] {
  const trimmed = history.slice(-max)
  const firstUser = trimmed.findIndex((m) => m.role === 'user')
  return firstUser > 0 ? trimmed.slice(firstUser) : trimmed
}

function numberInRange(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  if (value < min || value > max) return 0
  return value
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
}

/**
 * Read the advisor's answer, and refuse the parts that cannot be right.
 *
 * A fence is not 40 ft tall and the posts are not 40 ft apart. A model that
 * says so is wrong, and filling the calculator with it would be worse than
 * saying nothing.
 */
export function normaliseAnswer(raw: Partial<AdvisorAnswer> | undefined): AdvisorAnswer {
  const fenceType = raw?.recommendedFenceType
  return {
    answer:
      typeof raw?.answer === 'string' && raw.answer.trim().length > 0
        ? raw.answer.trim()
        : 'The advisor did not give an answer. Try describing the job again.',
    recommendedFenceType:
      typeof fenceType === 'string' && FENCE_TYPES.includes(fenceType) ? fenceType : '',
    recommendedHeightFt: numberInRange(raw?.recommendedHeightFt, 3, 12),
    recommendedSpacingFt: numberInRange(raw?.recommendedSpacingFt, 2, 12),
    estimatedRunFt: numberInRange(raw?.estimatedRunFt, 1, 20000),
    warnings: strings(raw?.warnings),
    questionsToAsk: strings(raw?.questionsToAsk),
    confidence:
      raw?.confidence === 'high' || raw?.confidence === 'medium' ? raw.confidence : 'low',
  }
}

const askAdvisorFn = httpsCallable<
  { question: string; history: AdvisorMessage[]; context: AdvisorContext },
  AdvisorAnswer
>(functions, 'askAdvisor')

/**
 * Ask the advisor about a job.
 */
export function askAdvisor(
  question: string,
  history: AdvisorMessage[],
  context: AdvisorContext,
) {
  return askAdvisorFn({ question, history: capHistory(history), context })
}
