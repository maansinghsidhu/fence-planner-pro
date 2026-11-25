import { VertexAI } from '@google-cloud/vertexai'
import { PROJECT_ID } from './admin'
import type { FenceReading } from './admin'

const LOCATION = process.env.VERTEX_LOCATION ?? 'us-central1'
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash'

/**
 * The schema the model has to answer in. Zero means "not sure" so the
 * client can tell the difference between a zero and a missing answer.
 */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    postCount: {
      type: 'integer',
      description:
        'Number of fence posts visible along the fence line. 0 if you cannot count them.',
    },
    estimatedHeightFt: {
      type: 'number',
      description:
        'Estimated fence height above grade in feet. Common heights are 3, 4, 6 and 8. 0 if unsure.',
    },
    material: {
      type: 'string',
      description:
        'One of: wood-privacy, wood-picket, chain-link, vinyl, rail. Empty string if unsure.',
    },
    style: {
      type: 'string',
      description:
        'Short description of the style, for example "6ft board-on-board privacy" or "4ft chain link with top rail". Empty string if unsure.',
    },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'How sure you are about the post count and height.',
    },
    notes: {
      type: 'string',
      description:
        'One or two sentences for the user. Mention anything that would change the estimate, such as the fence running out of frame.',
    },
  },
  required: ['postCount', 'estimatedHeightFt', 'material', 'style', 'confidence', 'notes'],
}

const SYSTEM_PROMPT = `You help fence contractors estimate a job from a photograph.

Look at the photo and answer with:
1. The number of fence posts visible along the fence line. Count the vertical posts that hold the fence up, including the end post and any corner. Do not count pickets, boards or mesh. If the fence runs out of the frame and you cannot see the whole run, still give your best count of what is visible and say so in the notes.
2. The fence height above grade in feet. Use common residential heights: 3ft, 4ft, 6ft, 8ft. If a person is standing next to the fence, they are about 5.7ft tall. Do not include the part of the post that is in the ground.
3. The material. Use exactly one of: wood-privacy (solid board fence), wood-picket (spaced vertical boards), chain-link (woven wire mesh), vinyl (routed plastic panels), rail (horizontal rails between posts).
4. The style in a few words.

Be conservative. If the photo is blurry, dark, too far away or does not show the fence clearly, say so in the notes and set confidence to low. Never guess a precise number you cannot support.`

export interface AnalysisResult {
  reading: FenceReading
  provider: 'vertex'
}

/**
 * Analyse a fence photo with Gemini on Vertex AI.
 *
 * The model never sees the raw base64 in a prompt string - it is passed as
 * inline image data so the bytes are not mangled by escaping.
 */
export async function analyseFencePhoto(
  imageBase64: string,
  mimeType: string,
): Promise<AnalysisResult> {
  const vertex = new VertexAI({ project: PROJECT_ID, location: LOCATION })
  const model = vertex.getGenerativeModel({
    model: MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      // The SDK types are stricter than the API accepts here.
      responseSchema: RESPONSE_SCHEMA as never,
      temperature: 0.2,
    },
    systemInstruction: {
      role: 'system',
      parts: [{ text: SYSTEM_PROMPT }],
    },
  })

  const result = await model.generateContent([
    {
      role: 'user',
      parts: [
        { text: 'Analyse this fence photo and estimate the run.' },
        { inlineData: { mimeType, data: imageBase64 } },
      ],
    },
  ] as never)

  const raw = result.response.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  const parsed = JSON.parse(raw) as {
    postCount?: number
    estimatedHeightFt?: number
    material?: string
    style?: string
    confidence?: string
    notes?: string
  }

  const confidence: FenceReading['confidence'] =
    parsed.confidence === 'high' || parsed.confidence === 'medium' ? parsed.confidence : 'low'

  return {
    reading: {
      postCount: parsed.postCount && parsed.postCount > 0 ? parsed.postCount : null,
      estimatedHeightFt:
        parsed.estimatedHeightFt && parsed.estimatedHeightFt > 0 ? parsed.estimatedHeightFt : null,
      material: parsed.material ? parsed.material : null,
      style: parsed.style ? parsed.style : null,
      confidence,
      notes: parsed.notes ?? '',
    },
    provider: 'vertex',
  }
}
