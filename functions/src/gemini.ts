import { VertexAI } from '@google-cloud/vertexai'
import { PROJECT_ID } from './admin'

/**
 * The Gemini plumbing, in one place.
 *
 * Two features use a model: the photo measurement and the advisor. They
 * share the client, the region and the model name, so a change to any of
 * them happens here.
 */

const LOCATION = process.env.VERTEX_LOCATION ?? 'us-central1'
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash'

export interface ModelOptions {
  /** The shape the model has to answer in. */
  schema: unknown
  /** What the model is for, and how it should behave. */
  system: string
  /** 0 is factual, higher is looser. */
  temperature?: number
}

/**
 * Build a model that answers in a given shape.
 */
export function createModel(options: ModelOptions) {
  const vertex = new VertexAI({ project: PROJECT_ID, location: LOCATION })
  return vertex.getGenerativeModel({
    model: MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      // The SDK types are stricter than the API accepts here.
      responseSchema: options.schema as never,
      temperature: options.temperature ?? 0.2,
    },
    systemInstruction: {
      role: 'system',
      parts: [{ text: options.system }],
    },
  })
}

/**
 * Read the model's answer.
 *
 * The model is told to answer in JSON, but it is a model, so the text is
 * read defensively rather than trusted.
 */
export function readJson<T>(result: unknown): T {
  const text =
    (
      result as {
        response?: { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      }
    ).response?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  return JSON.parse(text) as T
}
