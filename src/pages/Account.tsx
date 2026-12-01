import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { RecentLoginRequiredError } from '@/backend/types'
import { useCalc } from '@/state/CalcContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { usePreferences, type ThemeMode } from '@/state/PreferencesContext'
import { useProjects } from '@/lib/useProjects'
import { saveCloudProject } from '@/lib/projects'
import { downloadBackupJson, restoreBackupPayload } from '@/lib/backup'
import { triggerHaptic } from '@/lib/haptics'
import type { Route } from '@/lib/router'
import { BrandHero, ModalSheet, UserAvatar } from '@/components/BrandHero'
import { Badge, Callout, Card, SegmentedControl, Toggle } from '@/components/ui'

type LegalModal = 'privacy' | 'terms' | 'licenses' | null
type DeleteStep = 'closed' | 'step1' | 'step2' | 'reauth'

function formatSyncTime(ts: number | null): string {
  if (!ts) return 'Not synced yet'
  return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function AccountPage({ onNavigate }: { onNavigate?: (r: Route) => void }) {
  const {
    user,
    loading,
    flavor,
    isFirebaseConfigured,
    feedbackUrl,
    signOut,
    reauthenticateWithPassword,
    reauthenticateWithGoogle,
    deleteAccount,
  } = useAuth()
  const {
    input,
    setUnits,
    update,
    includeLabor,
    setIncludeLabor,
    syncBookNow,
    reloadPriceBookFromStorage,
    overrideCount,
  } = useCalc()
  const { tier, setTier } = useEntitlements()
  const {
    theme,
    setTheme,
    hapticsEnabled,
    setHapticsEnabled,
    lastSyncedAt,
    recordSynced,
    resetPreferences,
  } = usePreferences()
  const { projects, syncState, load: syncProjectsNow } = useProjects()

  const importInputRef = useRef<HTMLInputElement>(null)

  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [syncingNow, setSyncingNow] = useState(false)

  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [deleteStep, setDeleteStep] = useState<DeleteStep>('closed')
  const [deleting, setDeleting] = useState(false)
  const [reauthPassword, setReauthPassword] = useState('')
  const [reauthBusy, setReauthBusy] = useState(false)
  const [reauthError, setReauthError] = useState<string | null>(null)

  const [showClearCacheDialog, setShowClearCacheDialog] = useState(false)
  const [legalModal, setLegalModal] = useState<LegalModal>(null)
  const [devOpen, setDevOpen] = useState(false)

  const go = (route: Route) => {
    if (onNavigate) onNavigate(route)
    else window.location.hash = `#/${route}`
  }

  const handleSyncNow = async () => {
    if (!user) return
    setSyncingNow(true)
    setError(null)
    setNotice(null)
    triggerHaptic(hapticsEnabled)
    try {
      await Promise.all([syncProjectsNow(), syncBookNow()])
      recordSynced()
      setNotice('Projects and custom price book synced with the cloud.')
    } catch {
      setError('Cloud sync could not reach the server. Local changes are safe on this device.')
    } finally {
      setSyncingNow(false)
    }
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true)
    setError(null)
    setNotice(null)
    try {
      await signOut()
      setShowLogoutDialog(false)
      setNotice('Signed out. Your local projects and custom prices remain safely on this device.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign out.')
    } finally {
      setLoggingOut(false)
    }
  }

  const executeAccountDeletion = async (fromReauth = false) => {
    setDeleting(true)
    setError(null)
    if (!fromReauth) setReauthError(null)
    try {
      await deleteAccount()
      setDeleteStep('closed')
      setReauthPassword('')
      setNotice('Your account and synced cloud data have been permanently deleted.')
    } catch (err) {
      if (err instanceof RecentLoginRequiredError) {
        setDeleteStep('reauth')
        setReauthError(
          fromReauth
            ? 'Verification did not refresh your session. Try verifying again or log out and sign back in.'
            : null,
        )
      } else {
        setDeleteStep('closed')
        setError(err instanceof Error ? err.message : 'Could not delete your account.')
      }
    } finally {
      setDeleting(false)
    }
  }

  const handleReauthAndDelete = async (method: 'password' | 'google') => {
    setReauthBusy(true)
    setReauthError(null)
    try {
      if (method === 'password') {
        if (!reauthPassword) {
          setReauthError('Enter your password to verify your identity.')
          setReauthBusy(false)
          return
        }
        await reauthenticateWithPassword(reauthPassword)
      } else {
        await reauthenticateWithGoogle()
      }
      await executeAccountDeletion(true)
    } catch (err) {
      setReauthError(err instanceof Error ? err.message : 'Identity verification failed.')
    } finally {
      setReauthBusy(false)
    }
  }

  const handleExportBackup = () => {
    triggerHaptic(hapticsEnabled)
    const file = downloadBackupJson(input)
    setNotice(`Exported backup to ${file}.`)
  }

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setNotice(null)
    try {
      const text = await file.text()
      const res = restoreBackupPayload(text)
      reloadPriceBookFromStorage()
      if (user && tier === 'pro' && res.projects.length > 0) {
        await Promise.allSettled(res.projects.map((p) => saveCloudProject(user.uid, p)))
      }
      setNotice(
        `Restored ${res.importedProjects} project(s) and ${res.importedPrices} custom price(s).`,
      )
      await syncProjectsNow()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import that backup file.')
    } finally {
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  const handleShareApp = async () => {
    triggerHaptic(hapticsEnabled)
    const shareText =
      'Fence Planner Pro — post spacing, frost-depth holes, concrete bags, and material quotes.'
    const shareUrl = 'https://play.google.com/store/apps/details?id=app.fenceplanner.pro'
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Fence Planner Pro', text: shareText, url: shareUrl })
        return
      } catch {
        /* fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard?.writeText(`${shareText} ${shareUrl}`)
      setNotice('App link copied to clipboard.')
    } catch {
      setNotice('Share Fence Planner Pro: https://fence-planner.web.app')
    }
  }

  const handleClearCache = () => {
    resetPreferences()
    setShowClearCacheDialog(false)
    setNotice('App preferences reset. Your saved fence projects were kept safe.')
  }

  const hasPasswordProvider =
    user?.providerIds.includes('password') || (user?.providerIds.length ?? 0) === 0
  const hasGoogleProvider = user?.providerIds.includes('google.com')

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {notice && <Callout tone="good">{notice}</Callout>}
      {error && (
        <Callout tone="error">
          <span data-testid="account-error">{error}</span>
        </Callout>
      )}

      {/* 1. Account & Cloud Sync */}
      {flavor === 'foss' ? (
        <BrandHero
          eyebrow="Offline & Open-Source Build"
          title="Local-first privacy"
          subtitle="All projects, custom prices, PDF quotes, and photo post counts stay exclusively on this device with zero cloud trackers."
          badge={<Badge tone="good">FOSS Edition</Badge>}
        />
      ) : loading ? (
        <Card title="Account & Cloud Sync">
          <p className="text-sm text-ink-400">Checking account status...</p>
        </Card>
      ) : user ? (
        <Card
          title="Account & Cloud Sync"
          action={
            <Badge tone={syncState === 'error' ? 'warn' : 'good'}>
              {syncingNow || syncState === 'syncing'
                ? 'Syncing...'
                : syncState === 'error'
                  ? 'Offline'
                  : 'Synced'}
            </Badge>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <UserAvatar name={user.displayName} email={user.email} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink-100">
                  {user.displayName || 'Fence Planner Account'}
                </p>
                <p className="truncate text-xs text-ink-400">{user.email}</p>
                <p className="mt-0.5 text-[11px] text-ink-400">
                  Last synced: {formatSyncTime(lastSyncedAt)} • {projects.length} project(s) •{' '}
                  {overrideCount} custom price(s)
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="btn btn-primary min-h-11 w-full"
                disabled={syncingNow || !isFirebaseConfigured}
                onClick={() => void handleSyncNow()}
              >
                {syncingNow ? 'Syncing...' : 'Sync now'}
              </button>
              <button
                type="button"
                data-testid="logout-start"
                className="btn btn-ghost min-h-11 w-full"
                onClick={() => setShowLogoutDialog(true)}
              >
                Log out
              </button>
            </div>

            <div className="border-t border-ink-800 pt-3">
              <button
                type="button"
                data-testid="delete-account-start"
                className="btn btn-ghost min-h-11 w-full border-alert-600/30 text-alert-400 hover:border-alert-600/60"
                onClick={() => {
                  setError(null)
                  setDeleteStep('step1')
                }}
              >
                Delete account
              </button>
            </div>
          </div>
        </Card>
      ) : (
        <Card
          title="Account & Cloud Sync"
          action={<Badge tone="neutral">Offline mode</Badge>}
        >
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-ink-300">
              Sign in optionally to back up your fence projects and custom supplier price book
              across devices. No account is ever required to estimate or export PDF quotes.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="open-login-screen"
                className="btn btn-primary min-h-12 flex-1"
                onClick={() => go('login')}
              >
                Sign in / Create account
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* 2. Subscription & Plan Management */}
      <Card
        title="Plan & Pro Features"
        action={
          <Badge tone={tier === 'pro' ? 'good' : 'neutral'}>
            {tier === 'pro' ? 'Pro' : 'Free'}
          </Badge>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">
            {flavor === 'foss'
              ? 'All on-device estimating, hole schedules, PDF quotes, and local projects are unlocked in the FOSS edition.'
              : tier === 'pro'
                ? 'Pro features are active: cloud sync, AI job advisor, and cloud photo fallback are unlocked alongside all core estimating tools.'
                : 'Core estimating, PDF quotes, What-If tables, and on-device photo counting are unlocked. Upgrade to add cloud sync and AI features.'}
          </p>
          <button
            type="button"
            data-testid="open-subscription-screen"
            className="btn btn-ghost min-h-11 w-full"
            onClick={() => go('subscription')}
          >
            {flavor === 'foss' ? 'View included features' : 'Manage plan & Pro features'}
          </button>
        </div>
      </Card>

      {/* 3. App Preferences */}
      <Card title="App Preferences">
        <div className="space-y-4">
          <SegmentedControl
            label="Theme"
            value={theme}
            onChange={(v: ThemeMode) => {
              triggerHaptic(hapticsEnabled)
              setTheme(v)
            }}
            options={[
              { value: 'system', label: 'System' },
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
            ]}
          />

          <SegmentedControl
            label="Measurement units"
            value={input.units}
            onChange={(u) => {
              triggerHaptic(hapticsEnabled)
              setUnits(u)
            }}
            options={[
              { value: 'imperial', label: 'Imperial (ft/in)' },
              { value: 'metric', label: 'Metric (m/mm)' },
            ]}
          />

          <SegmentedControl
            label="Default concrete bag size"
            value={String(input.concreteBagLb) as '40' | '50' | '60' | '80'}
            onChange={(v) => {
              triggerHaptic(hapticsEnabled)
              update({ concreteBagLb: Number(v) as 40 | 50 | 60 | 80 })
            }}
            options={[
              { value: '40', label: '40 lb' },
              { value: '50', label: '50 lb' },
              { value: '60', label: '60 lb' },
              { value: '80', label: '80 lb' },
            ]}
          />

          <Toggle
            label="Include labour in estimates"
            hint="Adds installation labour range alongside material costs."
            checked={includeLabor}
            onChange={(v) => {
              triggerHaptic(hapticsEnabled)
              setIncludeLabor(v)
            }}
          />

          <Toggle
            label="Tactile haptics"
            hint="Subtle vibration feedback when switching presets or saving quotes."
            checked={hapticsEnabled}
            onChange={(v) => setHapticsEnabled(v)}
          />
        </div>
      </Card>

      {/* 4. Data & Privacy */}
      <Card title="Data & Privacy">
        <div className="space-y-2.5">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImportBackup(e.target.files?.[0])}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={handleExportBackup}
            >
              Export JSON backup
            </button>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={() => importInputRef.current?.click()}
            >
              Import JSON backup
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost min-h-11 w-full"
            onClick={() => setShowClearCacheDialog(true)}
          >
            Reset app preferences
          </button>
          <div className="grid gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full text-xs"
              onClick={() => setLegalModal('privacy')}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full text-xs"
              onClick={() => setLegalModal('terms')}
            >
              Terms of Service
            </button>
          </div>
        </div>
      </Card>

      {/* 5. About & Growth */}
      <Card title="About & Support">
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <a
              href="https://play.google.com/store/apps/details?id=app.fenceplanner.pro"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              Rate Fence Planner Pro
            </a>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={() => void handleShareApp()}
            >
              Share app
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <a
              href={feedbackUrl}
              target={flavor === 'foss' ? '_blank' : undefined}
              rel={flavor === 'foss' ? 'noreferrer' : undefined}
              className="btn btn-ghost min-h-11 w-full text-center"
            >
              Send feedback
            </a>
            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              onClick={() => setLegalModal('licenses')}
            >
              Open-source licenses
            </button>
          </div>
          <p className="text-center text-xs text-ink-400">
            Fence Planner Pro v1.0.0 ({flavor === 'foss' ? 'FOSS Offline Edition' : 'Google Play Edition'})
          </p>
        </div>
      </Card>

      {/* 6. Discreet Developer / Preview collapsible section (Play edition only) */}
      {flavor === 'play' && (
        <Card className="overflow-hidden">
          <button
            type="button"
            data-testid="developer-preview-toggle"
            aria-expanded={devOpen}
            onClick={() => setDevOpen((v) => !v)}
            className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              Developer & Plan Preview
            </span>
            <span className="text-xs text-ink-400">{devOpen ? 'Hide' : 'Show'}</span>
          </button>
          {devOpen && (
            <div className="space-y-3 border-t border-ink-800 p-4">
              <p className="text-xs leading-relaxed text-ink-300">
                Preview Free vs Pro feature gating locally on this device before Play Billing is
                enabled.
              </p>
              <SegmentedControl
                label="Preview mode"
                value={tier}
                onChange={(next) => {
                  triggerHaptic(hapticsEnabled)
                  setTier(next)
                }}
                options={[
                  { value: 'pro', label: 'Pro' },
                  { value: 'free', label: 'Free' },
                ]}
              />
            </div>
          )}
        </Card>
      )}

      {/* Logout Confirmation Modal */}
      <ModalSheet
        open={showLogoutDialog}
        title="Log out of cloud account?"
        onClose={() => !loggingOut && setShowLogoutDialog(false)}
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-200">
            Your saved fence projects and custom price book on this device will stay safe. Cloud
            sync will pause until you sign back in.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 flex-1"
              disabled={loggingOut}
              onClick={() => setShowLogoutDialog(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="logout-confirm"
              className="btn btn-primary min-h-11 flex-1"
              disabled={loggingOut}
              onClick={() => void handleConfirmLogout()}
            >
              {loggingOut ? 'Signing out...' : 'Log out'}
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Delete Account Two-Step + Re-Auth Modal */}
      <ModalSheet
        open={deleteStep !== 'closed'}
        title={
          deleteStep === 'reauth'
            ? 'Verify your identity'
            : deleteStep === 'step2'
              ? 'Final confirmation'
              : 'Delete account permanently?'
        }
        onClose={() => !deleting && !reauthBusy && setDeleteStep('closed')}
      >
        {deleteStep === 'step1' && (
          <div className="space-y-4">
            <Callout tone="warn" title="Permanent cloud deletion">
              Deleting your account permanently removes your cloud profile, synced cloud projects,
              and synced price book from Firebase. Projects saved locally on this device remain
              until you delete them.
            </Callout>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-11 flex-1"
                onClick={() => setDeleteStep('closed')}
              >
                Keep account
              </button>
              <button
                type="button"
                data-testid="delete-account-continue"
                className="btn btn-ghost min-h-11 flex-1 border-alert-600/50 text-alert-400"
                onClick={() => setDeleteStep('step2')}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {deleteStep === 'step2' && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-200">
              Confirm permanent deletion of <strong>{user?.email}</strong>. This action cannot be
              undone.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-11 flex-1"
                disabled={deleting}
                onClick={() => setDeleteStep('closed')}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="delete-account-confirm"
                className="btn min-h-11 flex-1 bg-alert-600 text-white hover:bg-alert-600/90"
                disabled={deleting}
                onClick={() => void executeAccountDeletion()}
              >
                {deleting ? 'Deleting...' : 'Yes, delete permanently'}
              </button>
            </div>
          </div>
        )}

        {deleteStep === 'reauth' && (
          <div className="space-y-4">
            <Callout tone="info" title="Recent sign-in required">
              For your security, please verify your sign-in before your cloud data and account are
              deleted. No cloud data has been deleted yet.
            </Callout>

            {hasGoogleProvider && (
              <button
                type="button"
                className="btn btn-ghost min-h-12 w-full border-ink-600 bg-ink-850 text-ink-100"
                disabled={reauthBusy || deleting}
                onClick={() => void handleReauthAndDelete('google')}
              >
                {reauthBusy ? 'Verifying...' : 'Verify with Google & Delete'}
              </button>
            )}

            {hasPasswordProvider && (
              <div className="space-y-2.5">
                <div>
                  <label className="label" htmlFor="reauth-password">
                    Confirm your password
                  </label>
                  <input
                    id="reauth-password"
                    type="password"
                    className="field min-h-12"
                    autoComplete="current-password"
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  data-testid="reauth-password-confirm"
                  className="btn min-h-11 w-full bg-alert-600 text-white"
                  disabled={reauthBusy || deleting}
                  onClick={() => void handleReauthAndDelete('password')}
                >
                  {reauthBusy || deleting ? 'Verifying & deleting...' : 'Verify & delete account'}
                </button>
              </div>
            )}

            {reauthError && <Callout tone="error">{reauthError}</Callout>}

            <button
              type="button"
              className="btn btn-ghost min-h-11 w-full"
              disabled={reauthBusy || deleting}
              onClick={() => setDeleteStep('closed')}
            >
              Cancel
            </button>
          </div>
        )}
      </ModalSheet>

      {/* Reset Preferences Modal */}
      <ModalSheet
        open={showClearCacheDialog}
        title="Reset app preferences?"
        onClose={() => setShowClearCacheDialog(false)}
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-200">
            Resets theme and haptic preferences back to defaults. Your saved projects and custom
            price book stay untouched.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost min-h-11 flex-1"
              onClick={() => setShowClearCacheDialog(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary min-h-11 flex-1"
              onClick={handleClearCache}
            >
              Reset preferences
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Legal / Licenses Reader Modal */}
      <ModalSheet
        open={legalModal !== null}
        title={
          legalModal === 'privacy'
            ? 'Privacy Policy'
            : legalModal === 'terms'
              ? 'Terms of Service'
              : 'Open-Source Licenses'
        }
        onClose={() => setLegalModal(null)}
      >
        {legalModal === 'privacy' && (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>Local-first calculator:</strong> All fence post spacing, hole schedules,
              concrete calculations, PDF quotes, and local projects run on your device.
            </p>
            <p>
              <strong>Optional Cloud Sync (Play edition):</strong> When you sign in, only your
              email, display name, saved projects, and price book overrides are stored in an
              isolated Firebase database dedicated solely to Fence Planner Pro.
            </p>
            <p>
              <strong>Photos & AI:</strong> On-device post counting never leaves your phone. Cloud
              AI features send only the prompt or scaled photo for that single request.
            </p>
            <p>
              <strong>Account deletion:</strong> Delete your account and cloud data anytime from{' '}
              <strong>Account &amp; Cloud Sync → Delete account</strong>.
            </p>
          </div>
        )}
        {legalModal === 'terms' && (
          <div className="space-y-3 text-xs leading-relaxed text-ink-200">
            <p>
              <strong>Field estimating guide:</strong> Fence Planner Pro provides material,
              post-hole, frost-depth, and budget estimates based on standard building practices and
              dated price guides. Always verify local building codes, property lines, utility
              locates (811), and supplier quotes before digging or ordering.
            </p>
            <p>
              <strong>Your data:</strong> You retain full ownership of all estimates, quotes, and
              custom pricing you enter.
            </p>
          </div>
        )}
        {legalModal === 'licenses' && (
          <div className="space-y-2 text-xs leading-relaxed text-ink-200">
            <p>Fence Planner Pro is open-source software licensed under the MIT License.</p>
            <ul className="list-disc space-y-1 pl-4 text-ink-300">
              <li>React & React DOM (MIT)</li>
              <li>Capacitor Core & Android (MIT)</li>
              <li>Tailwind CSS (MIT)</li>
              <li>jsPDF & jsPDF-AutoTable (MIT)</li>
            </ul>
          </div>
        )}
      </ModalSheet>
    </div>
  )
}
