import type { BackendAdapter } from '@/backend/types'

/**
 * Pure offline backend for the `foss` flavor.
 *
 * Contains zero Firebase, Google Play Services, Credential Manager, or
 * external network SDK references so F-Droid / FOSS builds remain 100% pure.
 */
export const backend: BackendAdapter = {
  flavor: 'foss',
  isFirebaseConfigured: false,
  tenantId: '',
  databaseId: '',
  feedbackUrl: 'https://github.com/maansinghsidhu/fence-planner-pro/issues',

  subscribeAuthState(cb) {
    cb(null)
    return () => {}
  },

  async signInWithEmail() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async signUpWithEmail() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async signInWithGoogle() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async signOut() {
    // No-op in offline FOSS edition.
  },

  async sendPasswordReset() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async reauthenticateWithPassword() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async reauthenticateWithGoogle() {
    throw new Error('Cloud accounts are not included in the offline FOSS edition.')
  },

  async deleteCurrentAccount() {
    // No-op in offline FOSS edition.
  },

  async syncProfile() {
    return { ok: false }
  },

  async listCloudProjects() {
    return []
  },

  async saveCloudProject() {
    // Offline FOSS edition stores projects locally on device.
  },

  async deleteCloudProject() {
    // Offline FOSS edition stores projects locally on device.
  },

  async loadCloudPriceBook() {
    return {}
  },

  async saveCloudPriceBook() {
    // Offline FOSS edition stores price book overrides locally on device.
  },

  async askCloudAdvisor() {
    throw new Error('Cloud AI advisor is unavailable in the offline FOSS edition.')
  },

  async analyzeCloudPhoto() {
    throw new Error('Cloud photo AI fallback is unavailable in the offline FOSS edition.')
  },
}
