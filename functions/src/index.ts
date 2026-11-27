import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { setGlobalOptions } from 'firebase-functions/v2'
import { PROJECT_ID, ensureUserDoc } from './admin'
import { analyseFencePhoto } from './ai'
import {
  askAdvisor as askAdvisorModel,
  isModelUnavailable,
  type AdvisorContext,
  type AdvisorMessage,
} from './advisor'

setGlobalOptions({ region: 'us-central1', maxInstances: 10 })

/**
 * Liveness check.
 */
export const health = onCall(async () => {
  return {
    ok: true,
    project: PROJECT_ID,
    time: new Date().toISOString(),
  }
})

/**
 * Create or refresh the caller's profile document.
 */
export const syncProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }
  await ensureUserDoc(request.auth.uid, request.auth.token.email, request.auth.token.name)
  return { ok: true }
})

/**
 * Analyse a fence photo.
 */
export const analyzeFencePhoto = onCall(
  { timeoutSeconds: 120, memory: '1GiB' },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in to continue.')
    }

    const imageBase64 = request.data?.imageBase64
    if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
      throw new HttpsError('invalid-argument', 'A photo is required.')
    }
    if (imageBase64.length > 8_000_000) {
      throw new HttpsError('invalid-argument', 'That photo is too large. Try a smaller one.')
    }

    // Strip a data URL prefix if the client sent one.
    const comma = imageBase64.indexOf(',')
    const base64 = comma >= 0 ? imageBase64.slice(comma + 1) : imageBase64
    const mimeMatch = /data:(image\/[a-z+.-]+);base64,/.exec(imageBase64)
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg'

    try {
      const { reading, provider } = await analyseFencePhoto(base64, mimeType)
      return { ...reading, provider }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'The AI service is unavailable.'
      console.error('analyzeFencePhoto failed', e)
      throw new HttpsError('internal', `The photo could not be analysed: ${message}`)
    }
  },
)

/**
 * Ask the AI advisor about a job.
 *
 * The contractor describes the job in their own words and the advisor helps
 * them think it through. The conversation is carried by the caller, so the
 * function holds no state.
 */
export const askAdvisor = onCall(
  { timeoutSeconds: 90, memory: '1GiB' },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in to continue.')
    }

    const question = request.data?.question
    if (typeof question !== 'string' || question.trim().length < 10) {
      throw new HttpsError('invalid-argument', 'Describe the job in a sentence or two.')
    }
    if (question.length > 2000) {
      throw new HttpsError('invalid-argument', 'That description is too long.')
    }

    const rawHistory = request.data?.history
    if (rawHistory !== undefined && !Array.isArray(rawHistory)) {
      throw new HttpsError('invalid-argument', 'The conversation is not in the right shape.')
    }

    const history: AdvisorMessage[] = []
    for (const entry of (Array.isArray(rawHistory) ? rawHistory : []) as unknown[]) {
      const item = entry as { role?: unknown; text?: unknown }
      if (item?.role !== 'user' && item?.role !== 'assistant') continue
      if (typeof item?.text !== 'string' || item.text.trim().length === 0) continue
      history.push({ role: item.role, text: item.text })
    }
    if (history.length > 20) {
      throw new HttpsError('invalid-argument', 'That conversation is too long to follow.')
    }

    const rawContext = (request.data?.context ?? {}) as Partial<AdvisorContext>
    const context: AdvisorContext = {
      fenceType: typeof rawContext.fenceType === 'string' ? rawContext.fenceType : '',
      heightFt: Number(rawContext.heightFt) || 0,
      spacingFt: Number(rawContext.spacingFt) || 0,
      runFt: Number(rawContext.runFt) || 0,
      posts: Number(rawContext.posts) || 0,
      bags: Number(rawContext.bags) || 0,
      costLow: Number(rawContext.costLow) || 0,
      costHigh: Number(rawContext.costHigh) || 0,
      units: typeof rawContext.units === 'string' ? rawContext.units : 'imperial',
    }

    try {
      return await askAdvisorModel([...history, { role: 'user', text: question.trim() }], context)
    } catch (e) {
      console.error('askAdvisor failed', e)
      if (isModelUnavailable(e)) {
        // The model is not available to this project. That is a project setup
        // problem, not something the contractor can do anything about, so the
        // message stays plain and the detail goes in the log.
        console.error(
          'The model is not available to this project. Open the Vertex AI console for this ' +
            'project once and accept the terms to give it access to the model.',
        )
        throw new HttpsError('failed-precondition', 'The advisor is not available right now.')
      }
      throw new HttpsError('internal', 'The advisor could not be reached. Try again in a moment.')
    }
  },
)

