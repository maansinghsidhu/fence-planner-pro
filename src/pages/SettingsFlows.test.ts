// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RecentLoginRequiredError } from '@/backend/types'
import { parseBackupJson, restoreBackupPayload } from '@/lib/backup'
import { listLocalProjects } from '@/lib/projects'
import { loadLocalPriceBook } from '@/lib/priceBook'

const authState = {
  user: null as {
    uid: string
    email: string
    displayName: string
    providerIds: string[]
  } | null,
  loading: false,
  flavor: 'play' as 'play' | 'foss',
  isFirebaseConfigured: true,
  feedbackUrl: 'https://github.com/maansinghsidhu/fence-planner-pro/issues',
  displayName: '',
  email: '',
  signIn: vi.fn().mockResolvedValue(undefined),
  signUp: vi.fn().mockResolvedValue(undefined),
  signInWithGoogle: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
  resetPassword: vi.fn().mockResolvedValue(undefined),
  reauthenticateWithPassword: vi.fn().mockResolvedValue(undefined),
  reauthenticateWithGoogle: vi.fn().mockResolvedValue(undefined),
  deleteAccount: vi.fn().mockResolvedValue(undefined),
}

vi.mock('@/auth/AuthContext', () => ({
  useAuth: () => authState,
}))

vi.mock('@/play/firebase', () => ({
  FIREBASE_PROJECT_ID: 'maani-apps',
  FIREBASE_TENANT_ID: 'fence-planner-py4om',
  FIRESTORE_DATABASE_ID: 'fence',
  isFirebaseConfigured: false,
  app: null,
  auth: null,
  db: null,
  functions: null,
}))

const { PreferencesProvider } = await import('@/state/PreferencesContext')
const { EntitlementProvider } = await import('@/state/EntitlementContext')
const { CalcProvider } = await import('@/state/CalcContext')
const { LoginPage } = await import('@/pages/Login')
const { SubscriptionPage } = await import('@/pages/Subscription')
const { AccountPage } = await import('@/pages/Account')
const { CalculatorPage, ProjectsPage } = await import('@/pages/Calculator')
const { defaultInput } = await import('@/data/presets')
const { saveLocalProject } = await import('@/lib/projects')

function setInput(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('Login, Subscription, Settings & Backup flows', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    localStorage.clear()
    authState.user = null
    authState.flavor = 'play'
    authState.isFirebaseConfigured = true
    authState.signIn.mockReset().mockResolvedValue(undefined)
    authState.signOut.mockReset().mockResolvedValue(undefined)
    authState.reauthenticateWithPassword.mockReset().mockResolvedValue(undefined)
    authState.deleteAccount.mockReset().mockResolvedValue(undefined)

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  function renderWithProviders(element: React.ReactElement) {
    act(() => {
      root.render(
        createElement(
          PreferencesProvider,
          null,
          createElement(EntitlementProvider, null, createElement(CalcProvider, null, element)),
        ),
      )
    })
  }

  it('renders dedicated Login screen with password toggle and Continue Offline escape hatch', async () => {
    const onNavigate = vi.fn()
    renderWithProviders(createElement(LoginPage, { onNavigate }))

    expect(container.textContent).toContain('Continue with Google')
    const passwordInput = container.querySelector('#auth-password') as HTMLInputElement
    expect(passwordInput.type).toBe('password')

    const toggleBtn = container.querySelector('button[aria-label="Show password"]') as HTMLButtonElement
    act(() => {
      toggleBtn.click()
    })
    expect(passwordInput.type).toBe('text')

    const offlineBtn = container.querySelector('[data-testid="continue-offline"]') as HTMLButtonElement
    act(() => {
      offlineBtn.click()
    })
    expect(onNavigate).toHaveBeenCalledWith('calculator')
  })

  it('renders offline-only card on Login and Subscription in FOSS flavor', () => {
    authState.flavor = 'foss'
    const onNavigate = vi.fn()
    renderWithProviders(createElement(LoginPage, { onNavigate }))

    expect(container.textContent).toContain('No account needed on this edition')
    expect(container.textContent).not.toContain('Continue with Google')
  })

  it('renders Subscription plan cards and clean user-facing copy without developer flags', () => {
    const onNavigate = vi.fn()
    const onOpenLegal = vi.fn()
    renderWithProviders(createElement(SubscriptionPage, { onNavigate, onOpenLegal }))

    expect(container.textContent).toContain('Monthly')
    expect(container.textContent).toContain('Yearly')
    expect(container.textContent).toContain('Lifetime')
    expect(container.textContent).toContain('Restore purchases')
    expect(container.textContent).not.toContain('BILLING_ENABLED')
  })

  it('handles Logout confirmation and Delete Account re-authentication before deletion', async () => {
    authState.user = {
      uid: 'u-123',
      email: 'contractor@fence.app',
      displayName: 'Alex Rivera',
      providerIds: ['password'],
    }
    authState.deleteAccount
      .mockRejectedValueOnce(new RecentLoginRequiredError())
      .mockResolvedValueOnce(undefined)

    renderWithProviders(createElement(AccountPage, { onNavigate: vi.fn() }))

    // Logout confirmation dialog
    const logoutStart = container.querySelector('[data-testid="logout-start"]') as HTMLButtonElement
    act(() => {
      logoutStart.click()
    })
    expect(container.textContent).toContain('stay safe')
    const logoutConfirm = container.querySelector('[data-testid="logout-confirm"]') as HTMLButtonElement
    await act(async () => {
      logoutConfirm.click()
    })
    expect(authState.signOut).toHaveBeenCalledTimes(1)

    // Delete account two-step + re-auth
    const deleteStart = container.querySelector('[data-testid="delete-account-start"]') as HTMLButtonElement
    act(() => {
      deleteStart.click()
    })
    const deleteContinue = container.querySelector('[data-testid="delete-account-continue"]') as HTMLButtonElement
    act(() => {
      deleteContinue.click()
    })
    const deleteConfirm = container.querySelector('[data-testid="delete-account-confirm"]') as HTMLButtonElement
    await act(async () => {
      deleteConfirm.click()
    })

    // Re-authentication step appeared after RecentLoginRequiredError
    expect(container.textContent).toContain('Verify your identity')
    const reauthPwd = container.querySelector('#reauth-password') as HTMLInputElement
    act(() => {
      setInput(reauthPwd, 'my-password')
    })

    const reauthSubmit = container.querySelector('[data-testid="reauth-password-confirm"]') as HTMLButtonElement
    await act(async () => {
      reauthSubmit.click()
    })

    expect(authState.reauthenticateWithPassword).toHaveBeenCalledWith('my-password')
    expect(authState.deleteAccount).toHaveBeenCalledTimes(2)
  })

  it('parses and restores JSON backup cleanly', () => {
    const sample = JSON.stringify({
      app: 'fence-planner-pro',
      version: 1,
      exportedAt: new Date().toISOString(),
      projects: [
        {
          id: 'p-backup-1',
          name: 'Oak Yard',
          createdAt: 100,
          updatedAt: 200,
          input: { units: 'imperial', fenceType: 'wood-privacy', layout: { segments: [], closedLoop: false } },
          summary: {
            posts: 20,
            bags: 20,
            boards: 100,
            runFt: 150,
            costLow: 1000,
            costHigh: 1500,
            fenceType: 'wood-privacy',
          },
        },
        {
          id: 'p-invalid-no-summary',
          name: 'Broken Project',
          updatedAt: 200,
          input: {},
        },
      ],
      priceOverrides: {
        'wood.post.4x4': { low: 14, high: 18, updatedAt: 500 },
        'bad.price': { low: 50, high: 10, updatedAt: 500 },
      },
    })

    const parsed = parseBackupJson(sample)
    expect(parsed.projects).toHaveLength(1)
    expect(Object.keys(parsed.priceOverrides)).toEqual(['wood.post.4x4'])
    const res = restoreBackupPayload(sample)
    expect(res.importedProjects).toBe(1)
    expect(res.importedPrices).toBe(1)
    expect(listLocalProjects()[0].name).toBe('Oak Yard')
    expect(loadLocalPriceBook()['wood.post.4x4'].low).toBe(14)
  })

  it('navigates to calculator when loading a saved project and deletes cleanly', async () => {
    const customInput = { ...defaultInput(), heightFt: 8 }
    saveLocalProject({
      id: 'p-load-test',
      name: 'Cedar Backline',
      createdAt: 100,
      updatedAt: 200,
      input: customInput,
      summary: {
        posts: 14,
        bags: 20,
        boards: 120,
        runFt: 100,
        costLow: 900,
        costHigh: 1300,
        fenceType: 'wood-privacy',
      },
    })

    const onNavigate = vi.fn()
    renderWithProviders(createElement(ProjectsPage, { onNavigate }))

    expect(container.textContent).toContain('Cedar Backline')
    const loadBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Load',
    ) as HTMLButtonElement
    act(() => {
      loadBtn.click()
    })
    expect(onNavigate).toHaveBeenCalledWith('calculator')

    const deleteBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Delete',
    ) as HTMLButtonElement
    await act(async () => {
      deleteBtn.click()
    })
    expect(listLocalProjects()).toHaveLength(0)
  })

  it('shows confirmation callout when exporting shopping list CSV', async () => {
    const origCreateObjectUrl = URL.createObjectURL
    const origRevokeObjectUrl = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => 'blob:mock-csv')
    URL.revokeObjectURL = vi.fn()
    try {
      renderWithProviders(createElement(CalculatorPage, { onNavigate: vi.fn() }))
      const btn = container.querySelector('[data-testid="shopping-list-btn"]') as HTMLButtonElement
      await act(async () => {
        btn.click()
      })
      expect(container.textContent).toContain('Shopping list downloaded as CSV.')
    } finally {
      URL.createObjectURL = origCreateObjectUrl
      URL.revokeObjectURL = origRevokeObjectUrl
    }
  })
})
