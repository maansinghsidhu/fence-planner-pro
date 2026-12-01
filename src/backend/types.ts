import type { FenceInput } from '@/engine'
import type { AdvisorAnswer, PhotoMeasurement } from '@/lib/ai/types'

export type AppFlavor = 'play' | 'foss'

export interface ProjectSummary {
  posts: number
  bags: number
  boards: number
  runFt: number
  costLow: number
  costHigh: number
  fenceType: string
}

export interface SavedProject {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  input: FenceInput
  summary: ProjectSummary
}

export interface PriceOverride {
  low: number
  high: number
  updatedAt: number
}

export type PriceOverrides = Record<string, PriceOverride>

export interface AuthUserSummary {
  uid: string
  email: string
  displayName: string
  providerIds: string[]
  lastSignInTime?: string
}

export class RecentLoginRequiredError extends Error {
  constructor(
    message = 'For your security, verify your sign-in before permanently deleting your account.',
  ) {
    super(message)
    this.name = 'RecentLoginRequiredError'
  }
}

export interface BackendAdapter {
  readonly flavor: AppFlavor
  readonly isFirebaseConfigured: boolean
  readonly tenantId: string
  readonly databaseId: string
  readonly feedbackUrl: string

  subscribeAuthState(cb: (user: AuthUserSummary | null) => void): () => void
  signInWithEmail(email: string, password: string): Promise<void>
  signUpWithEmail(name: string, email: string, password: string): Promise<void>
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>
  sendPasswordReset(email: string): Promise<void>
  reauthenticateWithPassword(password: string): Promise<void>
  reauthenticateWithGoogle(): Promise<void>
  deleteCurrentAccount(): Promise<void>

  syncProfile(): Promise<{ ok: boolean }>
  listCloudProjects(uid: string): Promise<SavedProject[]>
  saveCloudProject(uid: string, project: SavedProject): Promise<void>
  deleteCloudProject(uid: string, id: string): Promise<void>
  loadCloudPriceBook(uid: string): Promise<PriceOverrides>
  saveCloudPriceBook(uid: string, prices: PriceOverrides): Promise<void>

  askCloudAdvisor(payload: {
    question: string
    history: { role: 'user' | 'assistant'; text: string }[]
    context: unknown
  }): Promise<AdvisorAnswer>
  analyzeCloudPhoto(imageBase64: string): Promise<PhotoMeasurement>
}
