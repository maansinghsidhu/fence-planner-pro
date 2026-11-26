import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

/**
 * The purchase flow, end to end, without a real purchase.
 *
 * Google Play is faked at the Capacitor bridge, so the app sees exactly what
 * it would see on an Android phone. The Cloud Function that verifies the
 * purchase is stubbed at the network, so the test checks the contract
 * between the app and the server: the product id, the purchase token and
 * the payload shape.
 *
 * The Pro claim is then set from the admin SDK, which is what the server
 * does once it has confirmed a purchase, and the app is asked to pick it up.
 *
 * Set FIREBASE_ADMIN_KEY_PATH and E2E_PASSWORD to run these.
 */

const ADMIN_KEY = process.env.FIREBASE_ADMIN_KEY_PATH ?? ''
const E2E_EMAIL = process.env.E2E_EMAIL ?? 'e2e-pro@fenceplanner.app'
const E2E_PASSWORD = process.env.E2E_PASSWORD ?? ''
const PURCHASE_TOKEN = 'tok-e2e-purchase-1'
const SCRIPT = resolve(process.cwd(), 'functions', 'scripts', 'e2e-account.mjs')

function admin(command: string, ...args: string[]): Record<string, unknown> {
  const out = execFileSync(process.execPath, [SCRIPT, command, ...args], {
    encoding: 'utf8',
    env: { ...process.env, FIREBASE_ADMIN_KEY_PATH: ADMIN_KEY },
  })
  return JSON.parse(out) as Record<string, unknown>
}

/**
 * Pretend to be an Android phone with a working Play Billing plugin.
 *
 * Capacitor picks its platform from CapacitorCustomPlatform, and a plugin
 * header turns the call into a native promise, which is what the app calls.
 */
async function installFakePlay(page: Page) {
  await page.addInitScript((token: string) => {
    const win = globalThis as unknown as Record<string, unknown>
    win.CapacitorCustomPlatform = { name: 'android' }

    const calls: unknown[] = []
    win.__playCalls = calls

    const fake = {
      initialize: () => ({ available: true }),
      queryProducts: (args: { productIds: string[] }) => ({
        products: (args?.productIds ?? []).map((id) => ({
          productId: id,
          title: 'Fence Planner Pro',
          description: 'One time purchase, no subscription.',
          price: '$24.99',
          currency: 'USD',
        })),
      }),
      purchase: (args: { productId: string }) => {
        calls.push({ method: 'purchase', args })
        return {
          purchaseToken: token,
          productId: args.productId,
          orderId: 'GPA.E2E.1',
          acknowledged: false,
        }
      },
      acknowledge: (args: { purchaseToken: string; productId: string }) => {
        calls.push({ method: 'acknowledge', args })
        return { acknowledged: true }
      },
      restore: () => ({ purchases: [] }),
    }

    const dispatch = fake as unknown as Record<string, (args: unknown) => unknown>

    const cap = (win.Capacitor ?? {}) as Record<string, unknown>
    cap.PluginHeaders = [
      {
        name: 'InAppBilling',
        methods: Object.keys(fake).map((name) => ({ name, rtype: 'promise' })),
      },
    ]
    cap.nativePromise = (plugin: string, method: string, args: unknown) => {
      const fn = dispatch[method]
      if (!fn) return Promise.reject(new Error(`${plugin}.${method} is not implemented`))
      return Promise.resolve(fn(args))
    }
    win.Capacitor = cap
  }, PURCHASE_TOKEN)
}

/** Stub the verification function and record what the app sent it. */
async function stubVerification(page: Page, calls: unknown[]) {
  await page.route('**/verifyPlayPurchase', async (route) => {
    calls.push(route.request().postDataJSON())
    const payload = { ok: true, pro: true, orderId: 'GPA.E2E.1', acknowledged: true }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ result: payload, data: payload }),
    })
  })
}

/**
 * Sign in with the test account.
 *
 * The identity service throttles sign ins when the same account signs in
 * again and again, so a throttled attempt is waited out and retried rather
 * than failing the run.
 */
async function signIn(page: Page) {
  const signedIn = page.getByRole('heading', { name: 'Your account' })

  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto('/#/account')
    await page.getByLabel('Email').fill(E2E_EMAIL)
    await page.getByLabel('Password').fill(E2E_PASSWORD)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()

    const ok = await signedIn
      .waitFor({ state: 'visible', timeout: 8000 })
      .then(() => true)
      .catch(() => false)
    if (ok) return

    await page.waitForTimeout(3000)
  }

  const message = await page
    .getByTestId('account-error')
    .innerText()
    .catch(() => '')
  await expect(signedIn, `Could not sign in. The app said: ${message}`).toBeVisible({
    timeout: 15_000,
  })
}
test.describe('pro purchase', () => {
  test.skip(!ADMIN_KEY || !E2E_PASSWORD, 'set FIREBASE_ADMIN_KEY_PATH and E2E_PASSWORD')

  let uid = ''

  test.beforeAll(() => {
    const result = admin('ensure', E2E_EMAIL, E2E_PASSWORD)
    uid = String(result.uid)
  })

  test.afterAll(() => {
    if (uid) admin('clear-pro', uid)
  })

  test('buys Pro, tells the server about it, and unlocks the account', async ({ page }) => {
    await installFakePlay(page)
    const verifyCalls: unknown[] = []
    await stubVerification(page, verifyCalls)

    await signIn(page)
    await page.goto('/#/pro')

    await page.getByRole('button', { name: 'Unlock Pro' }).click()

    // The app asked Play for the right product.
    const playCalls = (await page.evaluate(
      () => (globalThis as unknown as { __playCalls: unknown[] }).__playCalls,
    )) as {
      method: string
      args: { productId?: string; purchaseToken?: string }
    }[]
    expect(playCalls.some((c) => c.method === 'purchase')).toBe(true)
    const purchase = playCalls.find((c) => c.method === 'purchase')
    expect(purchase?.args.productId).toBe('pro_lifetime')

    // And told the server about the purchase in the shape it expects.
    await expect.poll(() => verifyCalls.length).toBe(1)
    expect(verifyCalls[0]).toEqual({
      data: { productId: 'pro_lifetime', purchaseToken: PURCHASE_TOKEN },
    })

    // The app says the purchase went through.
    await expect(page.getByText(/active|unlocked|thanks/i)).toBeVisible()

    // Now the server sets the claim, exactly as it does after a real
    // purchase, and the app picks it up on the next token refresh.
    admin('set-pro', uid)
    await page.getByRole('button', { name: 'Unlock Pro' }).click()
    await expect(page.getByText('Pro is active')).toBeVisible()

    // The account page agrees.
    await page.goto('/#/account')
    const accountCard = page.locator('section', {
      has: page.getByRole('heading', { name: 'Your account' }),
    })
    await expect(accountCard.getByText('Pro', { exact: true })).toBeVisible()
  })

  test('tells a signed out visitor that Pro needs an account', async ({ page }) => {
    await page.goto('/#/pro')
    await expect(page.getByText('Sign in first')).toBeVisible()
  })

  test('does not open Google Play in the browser', async ({ page }) => {
    await page.goto('/#/pro')
    await page.getByRole('button', { name: 'Unlock Pro' }).click()
    await expect(page.getByText(/sold through Google Play/i)).toBeVisible()
  })

  test('checks for a purchase from the account page', async ({ page }) => {
    await signIn(page)
    await page.getByRole('button', { name: 'Check for a purchase' }).click()
    await expect(page.getByText(/not available on this device/i)).toBeVisible()
  })

  test('shows a purchase that is still waiting to be confirmed', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'fpp.pendingPurchases.v1',
        JSON.stringify([
          { productId: 'pro_lifetime', purchaseToken: 'tok-pending', queuedAt: 1 },
        ]),
      )
    })
    await signIn(page)
    await expect(page.getByText('Waiting for Google Play')).toBeVisible()
  })

  test('keeps the price book behind Pro', async ({ page }) => {
    await page.goto('/#/prices')
    await expect(page.getByText('A Pro feature')).toBeVisible()
    await expect(page.getByRole('button', { name: /Unlock Pro/ })).toBeVisible()
  })

  test('changes a price and the estimate follows', async ({ page }) => {
    admin('set-pro', uid)
    await signIn(page)

    await page.goto('/#/calculator')
    const before = await page.getByTestId('stat-material').innerText()

    await page.goto('/#/prices')
    await expect(page.getByRole('heading', { name: 'Your price book' })).toBeVisible()

    const inEstimate = page.locator('section', {
      has: page.getByRole('heading', { name: 'In this estimate' }),
    })
    const row = inEstimate.getByTestId('price-wood.post.4x4')
    // Values nothing else would use, so the edit is always a real change.
    await row.getByLabel('Low').fill('137')
    await row.getByLabel('High').fill('149')

    // This price is now the user's own.
    await expect(row.getByText('Your price')).toBeVisible()

    // Wait for the cloud write, then wipe the copy on the device and reload.
    // The price can only come back from the cloud.
    await page.waitForTimeout(2500)
    await page.evaluate(() => localStorage.removeItem('fpp.priceOverrides.v1'))
    await page.reload()
    await expect(row.getByText('Your price')).toBeVisible()

    await page.goto('/#/calculator')
    await expect(page.getByTestId('stat-material')).not.toHaveText(before)

    // Leave the account as it was found.
    await page.goto('/#/prices')
    await page.getByRole('button', { name: 'Go back to the guide prices' }).click()
    await expect(page.getByText('0 prices changed')).toBeVisible()
    await page.waitForTimeout(2500)
  })

  test('compares two projects side by side', async ({ page }) => {
    admin('set-pro', uid)
    await signIn(page)

    // Save one privacy fence.
    await page.goto('/#/calculator')
    await page.getByLabel('Project name').fill('Back garden')
    await page.getByRole('button', { name: /Save to this device/ }).click()
    await expect(page.getByText('Saved on this device')).toBeVisible()

    // And one vinyl fence, which costs a different amount.
    await page.getByTestId('preset-vinyl').click()
    await page.getByLabel('Project name').fill('Front garden')
    await page.getByRole('button', { name: /Save to this device/ }).click()

    await page.goto('/#/compare')
    await expect(page.getByRole('heading', { name: 'Compare projects' })).toBeVisible()

    // Pick the job on screen and one saved project.
    await page.getByTestId('candidate-on-screen').click()
    await page.locator('[data-testid^="candidate-p-"]').first().click()

    const table = page.getByRole('table')
    await expect(table).toBeVisible()
    await expect(table.locator('thead th')).toHaveCount(3)
    await expect(page.getByRole('rowheader', { name: 'Total', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What differs' })).toBeVisible()

    // The diagram opens on its own, where it can be read.
    await page.getByRole('button', { name: 'Diagram' }).first().click()
    await expect(page.getByRole('heading', { name: /post layout/ })).toBeVisible()
  })

  test('keeps the AI advisor behind Pro', async ({ page }) => {
    await page.goto('/#/advisor')
    await expect(page.getByText('A Pro feature')).toBeVisible()
    await expect(page.getByRole('button', { name: /Unlock Pro/ })).toBeVisible()
  })

  test('holds a conversation with the advisor and applies what it says', async ({ page }) => {
    admin('set-pro', uid)

    const calls: { question: string; history: { role: string; text: string }[] }[] = []
    await page.route('**/askAdvisor', async (route) => {
      const body = route.request().postDataJSON() as {
        data: { question: string; history: { role: string; text: string }[] }
      }
      calls.push(body.data)
      const payload = {
        answer: 'A 6ft privacy fence is the right call here.',
        recommendedFenceType: 'wood-privacy',
        recommendedHeightFt: 6,
        recommendedSpacingFt: 8,
        estimatedRunFt: 150,
        warnings: ['The slope changes the post lengths'],
        questionsToAsk: ['Where is the boundary?'],
        confidence: 'medium',
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ result: payload, data: payload }),
      })
    })

    await signIn(page)
    await page.goto('/#/advisor')
    await expect(page.getByRole('heading', { name: 'AI advisor' })).toBeVisible()

    // Ask about the job.
    await page.getByLabel('Describe the job').fill(
      'I need 150 feet of 6ft privacy fence along the back and the ground slopes.',
    )
    await page.getByRole('button', { name: 'Ask the advisor' }).click()

    await expect(page.getByText('A 6ft privacy fence is the right call here.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What it suggests' })).toBeVisible()
    await expect(page.getByText('The slope changes the post lengths')).toBeVisible()
    await expect(page.getByText('Where is the boundary?')).toBeVisible()

    // Ask a follow up. It has to carry the first turn, or the model has no
    // idea what it is being asked about.
    await page.getByLabel('Describe the job').fill('Do the end posts need to be bigger?')
    await page.getByRole('button', { name: 'Ask the advisor' }).click()
    await expect.poll(() => calls.length).toBe(2)
    expect(calls[1].history.map((h) => h.text)).toContain(
      'I need 150 feet of 6ft privacy fence along the back and the ground slopes.',
    )

    // The advice can be written into the calculator. Each answer carries its
    // own button, so the first one is the answer to the first question.
    await page.getByRole('button', { name: 'Use this in the calculator' }).first().click()
    await expect(page.getByText(/Changed the fence type/)).toBeVisible()
  })
})
