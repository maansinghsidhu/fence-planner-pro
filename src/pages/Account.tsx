import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { Badge, Callout, Card, SegmentedControl } from '@/components/ui'
import { listPendingPurchases, restorePro } from '@/lib/purchases'

type Mode = 'signin' | 'signup'

export function AccountPage() {
  const {
    user,
    pro,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    refreshPro,
  } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(() => listPendingPurchases().length)
  const [restoring, setRestoring] = useState(false)
  const [restoreNote, setRestoreNote] = useState<{
    tone: 'info' | 'warn' | 'error' | 'good'
    text: string
  } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password)
      } else {
        await signUp(name, email.trim(), password)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.'
      setError(
        message.includes('auth/invalid-credential')
          ? 'That email and password do not match an account.'
          : message.includes('auth/email-already-in-use')
            ? 'There is already an account with that email.'
            : message.includes('auth/weak-password')
              ? 'Choose a password with at least 6 characters.'
              : message,
      )
    } finally {
      setBusy(false)
    }
  }

  const handleRestore = async () => {
    setRestoring(true)
    setRestoreNote(null)
    try {
      const outcome = await restorePro()
      setPending(outcome.pending)
      if (outcome.granted) {
        await refreshPro()
        setRestoreNote({ tone: 'good', text: outcome.message })
      } else {
        setRestoreNote({ tone: outcome.noPlay ? 'info' : 'warn', text: outcome.message })
      }
    } catch (e) {
      setRestoreNote({
        tone: 'error',
        text: e instanceof Error ? e.message : 'The purchase could not be checked.',
      })
    } finally {
      setRestoring(false)
    }
  }

  if (loading) {
    return (
      <Card title="Account">
        <p className="text-sm text-ink-400">Loading...</p>
      </Card>
    )
  }

  if (user) {
    return (
      <div className="space-y-3">
        <Card
          title="Your account"
          action={<Badge tone={pro ? 'good' : 'neutral'}>{pro ? 'Pro' : 'Free'}</Badge>}
        >
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Name</dt>
              <dd className="text-right font-medium text-ink-100">
                {user.displayName || 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Email</dt>
              <dd className="truncate text-right font-medium text-ink-100">{user.email}</dd>
            </div>
          </dl>
          <button type="button" className="btn btn-ghost mt-4 w-full" onClick={() => void signOut()}>
            Sign out
          </button>
        </Card>

        {!pro && (
          <Callout tone="info" title="What Pro adds">
            Cloud sync for your projects, PDF quotes, custom waste, photo measurement and the AI
            advisor. One payment, no subscription.
          </Callout>
        )}

        <Card title="Your purchase">
          <div className="space-y-3">
            {pending > 0 && (
              <Callout tone="warn" title="Waiting for Google Play">
                A purchase on this device has not been confirmed yet. It will be checked again the
                next time you open the app. Nothing has been lost.
              </Callout>
            )}

            <p className="text-sm leading-relaxed text-ink-300">
              Pro belongs to your account, so it follows you to every device you sign in on. If you
              bought it and this account does not show it, check again.
            </p>

            <button
              type="button"
              className="btn btn-ghost w-full"
              disabled={restoring}
              onClick={() => void handleRestore()}
            >
              {restoring ? 'Checking...' : 'Check for a purchase'}
            </button>

            {restoreNote && <Callout tone={restoreNote.tone}>{restoreNote.text}</Callout>}
          </div>
        </Card>
      </div>
    )
  }

  return (
    <Card title="Sign in">
      <div className="space-y-4">
        <SegmentedControl
          value={mode}
          onChange={(v) => {
            setMode(v)
            setError(null)
          }}
          options={[
            { value: 'signin', label: 'Sign in' },
            { value: 'signup', label: 'Create account' },
          ]}
        />

        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                className="field"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="field"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="field"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy ? 'Working...' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-ink-800" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-ink-900 px-3 text-xs text-ink-400">or</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-ghost w-full"
          onClick={() => {
            setError(null)
            void signInWithGoogle().catch((e) =>
              setError(e instanceof Error ? e.message : 'Google sign in failed.'),
            )
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z"
            />
          </svg>
          Continue with Google
        </button>

            {error && (
              <Callout tone="error">
                <span data-testid="account-error">{error}</span>
              </Callout>
            )}
        {notice && <Callout tone="good">{notice}</Callout>}

        {mode === 'signin' && (
          <button
            type="button"
            className="w-full text-xs text-ink-400 underline hover:text-ink-300"
            onClick={() => {
              if (!email.trim()) {
                setError('Enter your email first, then tap reset.')
                return
              }
              void resetPassword(email.trim())
                .then(() => setNotice('Check your email for a reset link.'))
                .catch(() => setError('That email address is not registered.'))
            }}
          >
            Forgot your password?
          </button>
        )}

        <Callout tone="info">
          You do not need an account to use the calculator. An account is only needed for Pro and for
          syncing projects between devices.
        </Callout>
      </div>
    </Card>
  )
}
