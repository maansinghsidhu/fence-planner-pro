import { createModel, readJson } from './gemini'

/**
 * The AI advisor.
 *
 * The contractor describes a job in their own words and the advisor helps
 * them think it through, against the estimate already on screen. It never
 * quotes: it points out what the estimate says, what might change it, and
 * what to ask the customer before ordering.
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
  /** The advice, in plain words. */
  answer: string
  /** One of the five fence types, or empty when the advisor is not sure. */
  recommendedFenceType: string
  /** Height above grade in feet. 0 when not sure. */
  recommendedHeightFt: number
  /** Post spacing on centre in feet. 0 when not sure. */
  recommendedSpacingFt: number
  /** Length of the run in feet. 0 when not sure. */
  estimatedRunFt: number
  /** Things that could go wrong, or that need checking on site. */
  warnings: string[]
  /** What to ask the customer before ordering. */
  questionsToAsk: string[]
  confidence: 'low' | 'medium' | 'high'
}

const FENCE_TYPES = ['wood-privacy', 'wood-picket', 'chain-link', 'vinyl', 'rail']

/**
 * The shape the model has to answer in.
 *
 * Zero means "not sure", so the app can tell the difference between a zero
 * and a missing answer.
 */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description:
        'The advice in plain words, at most three short paragraphs. Ask one question here if something is missing.',
    },
    recommendedFenceType: {
      type: 'string',
      description:
        'One of: wood-privacy, wood-picket, chain-link, vinyl, rail. Empty string when the advisor is not sure.',
    },
    recommendedHeightFt: {
      type: 'number',
      description:
        'Height above grade in feet, between 3 and 12. 0 when the contractor has not said and the advisor is not sure.',
    },
    recommendedSpacingFt: {
      type: 'number',
      description:
        'Post spacing on centre in feet, between 2 and 12. 0 when the contractor has not said and the advisor is not sure.',
    },
    estimatedRunFt: {
      type: 'number',
      description:
        'Length of the whole run in feet. 0 when the contractor has not said how long it is. Never guess this.',
    },
    warnings: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Things that could go wrong or that need checking on site: a slope, animals to keep in, wet ground, access, a run longer than one delivery.',
    },
    questionsToAsk: {
      type: 'array',
      items: { type: 'string' },
      description:
        'What the contractor should ask the customer before ordering: the boundary, access, removal of the old fence, the neighbour, utilities.',
    },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'How sure the advisor is. Use low when the description is thin.',
    },
  },
  required: [
    'answer',
    'recommendedFenceType',
    'recommendedHeightFt',
    'recommendedSpacingFt',
    'estimatedRunFt',
    'warnings',
    'questionsToAsk',
    'confidence',
  ],
}

const SYSTEM_PROMPT = `You are the estimator inside Fence Planner Pro, which fence contractors use to work out post spacing, post holes, concrete and materials for a run of fence.

The contractor has told you about a job in their own words. Your job is to help them think it through, not to hand them a quote.

How to answer:
- Start from the estimate they already have on screen. It is their running total and take-off for the fence they are pricing. Say when you think it is right and say when you think it is wrong.
- Be concrete, and use the trade conventions: post spacing on centre, hole diameter and depth, whether the posts need concrete, and how the soil and the frost line change the footing.
- When the description is missing something that changes the answer - the run length, the height, whether there is a slope, whether the fence has to keep animals in or a view out - ask for it. One short question at a time, in the answer.
- Never invent a measurement. If the contractor did not say how long the run is, do not guess it: set estimatedRunFt to 0 and ask.
- Do not present your numbers as a quote. This is a budgeting guide. Say plainly that the price depends on what the supplier charges and on what is found when the ground is opened.
- If the job is not about a fence, say so plainly and ask what they are trying to build.
- Keep it short. A contractor is standing in a yard with a phone. Three short paragraphs at the most.

The recommendation fields are what the app uses to fill in the calculator, so only fill them in when the contractor has actually said what the fence should be.`

/** The estimate as the model reads it. */
function contextBlock(context: AdvisorContext): string {
  return [
    'The estimate currently on the contractor\'s screen:',
    `- Fence type: ${context.fenceType || 'not chosen'}`,
    `- Height: ${context.heightFt} ft above grade`,
    `- Post spacing: ${context.spacingFt} ft on centre`,
    `- Total run: ${context.runFt} ft`,
    `- Posts: ${context.posts}`,
    `- Concrete: ${context.bags} bags`,
    `- Materials cost: $${context.costLow} to $${context.costHigh}`,
  ].join('\n')
}

function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
}

/**
 * Read the model's answer defensively.
 *
 * The model is told what shape to answer in, but a model is a model.
 */
export function toAnswer(raw: Partial<AdvisorAnswer> | undefined): AdvisorAnswer {
  const fenceType = raw?.recommendedFenceType
  return {
    answer:
      typeof raw?.answer === 'string' && raw.answer.trim().length > 0
        ? raw.answer.trim()
        : 'The advisor did not give an answer. Try describing the job again.',
    recommendedFenceType:
      typeof fenceType === 'string' && FENCE_TYPES.includes(fenceType) ? fenceType : '',
    recommendedHeightFt: numberOrZero(raw?.recommendedHeightFt),
    recommendedSpacingFt: numberOrZero(raw?.recommendedSpacingFt),
    estimatedRunFt: numberOrZero(raw?.estimatedRunFt),
    warnings: strings(raw?.warnings),
    questionsToAsk: strings(raw?.questionsToAsk),
    confidence:
      raw?.confidence === 'high' || raw?.confidence === 'medium' ? raw.confidence : 'low',
  }
}

/**
 * True when the model itself is the problem.
 *
 * The SDK wraps the real error, so the status code is on the cause rather
 * than on the error that was thrown.
 */
export function isModelUnavailable(error: unknown): boolean {
  for (const candidate of [error, (error as { cause?: unknown })?.cause]) {
    if (!candidate) continue
    const raw =
      (candidate as { code?: unknown }).code ?? (candidate as { status?: unknown }).status
    if (raw === 404 || raw === '404') return true
    if (typeof raw === 'string' && raw.toUpperCase() === 'NOT_FOUND') return true
  }
  return false
}

/**
 * Ask the advisor about a job.
 *
 * The conversation is carried by the caller, so this function holds no
 * state and can be scaled out freely.
 */
export async function askAdvisor(
  messages: AdvisorMessage[],
  context: AdvisorContext,
): Promise<AdvisorAnswer> {
  const model = createModel({
    schema: RESPONSE_SCHEMA,
    system: SYSTEM_PROMPT,
    temperature: 0.3,
  })

  const first = messages[0]
  const contents = [
    {
      role: 'user',
      parts: [{ text: `${contextBlock(context)}\n\n${first?.text ?? ''}` }],
    },
    ...messages.slice(1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
  ]

  const result = await model.generateContent(contents as never)
  return toAnswer(readJson(result))
}
