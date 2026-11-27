/**
 * What the app needs from the AI, and what it gives back.
 *
 * The app does not know whether an answer came from the phone or from the
 * cloud. That is the point: the implementation can change without the pages
 * changing with it.
 */

/** A photo to measure. */
export interface PhotoInput {
  /** The image as a data URL. */
  dataUrl: string
  width: number
  height: number
}

/** What a photo told us about the fence. */
export interface PhotoMeasurement {
  /** How many posts the fence has. 0 when it could not be counted. */
  postCount: number
  /** Height above grade in feet. 0 when it is not known. */
  heightFt: number
  /** What the fence is made of. */
  material: string
  /** How sure we are. */
  confidence: 'low' | 'medium' | 'high'
  /** Anything worth saying about the photo. */
  notes: string
  /** Where the measurement came from. */
  source: 'on-device' | 'cloud'
}

/** Something that can count the posts in a photo. */
export interface PhotoMeasurer {
  measure(input: PhotoInput): Promise<PhotoMeasurement>
}

export interface AdvisorMessage {
  role: 'user' | 'assistant'
  text: string
}

/** The estimate on screen when the contractor asks. */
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

/** Something that can think a job through. */
export interface Advisor {
  ask(input: {
    question: string
    history: AdvisorMessage[]
    context: AdvisorContext
  }): Promise<AdvisorAnswer>
}
