import { t } from '@/i18n'

/**
 * Maps Firebase Auth and native Credential Manager exceptions to clear,
 * user-friendly messages without exposing raw error codes or stack traces.
 */
export function friendlyAuthError(err: unknown, fallback = t('authErrFallback')): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : ''
  const rawMessage = err instanceof Error ? err.message : ''
  const combined = `${code} ${rawMessage}`.toLowerCase()

  if (combined.includes('cancelled') || combined.includes('popup-closed-by-user')) {
    return t('authErrCancelled')
  }
  if (combined.includes('invalid-credential') || combined.includes('wrong-password')) {
    return t('authErrInvalidCred')
  }
  if (combined.includes('user-not-found')) {
    return t('authErrUserNotFound')
  }
  if (combined.includes('invalid-email')) {
    return t('authErrInvalidEmail')
  }
  if (combined.includes('email-already-in-use')) {
    return t('authErrEmailInUse')
  }
  if (combined.includes('weak-password')) {
    return t('authErrWeakPassword')
  }
  if (combined.includes('too-many-requests')) {
    return t('authErrTooMany')
  }
  if (combined.includes('network-request-failed') || combined.includes('unavailable')) {
    return t('authErrNetwork')
  }
  if (combined.includes('requires-recent-login')) {
    return t('authErrRecentLogin')
  }
  if (combined.includes('no_credential') || combined.includes('no google account')) {
    return t('authErrNoGoogle')
  }
  if (combined.includes('user-mismatch') || combined.includes('credential-already-in-use')) {
    return t('authErrUserMismatch')
  }

  if (rawMessage && !rawMessage.includes('Firebase:') && !rawMessage.includes('auth/')) {
    return rawMessage
  }
  return fallback
}
