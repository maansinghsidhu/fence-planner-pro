import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import { capHistory } from './advisorCore'
import type { Advisor, AdvisorAnswer } from './types'

/**
 * The advisor, answered by Gemini on the server.
 *
 * This is the expensive implementation: every turn is a model call. The
 * guards on the function keep it inside its budget.
 */

const askAdvisorFn = httpsCallable<
  { question: string; history: { role: 'user' | 'assistant'; text: string }[]; context: unknown },
  AdvisorAnswer
>(functions, 'fenceAskAdvisor')

export const cloudAdvisor: Advisor = {
  async ask({ question, history, context }) {
    const res = await askAdvisorFn({ question, history: capHistory(history), context })
    return res.data
  },
}
