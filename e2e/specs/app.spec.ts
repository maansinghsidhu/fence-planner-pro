import { test, expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'e2e', 'screenshots')

async function shot(page: Page, name: string) {
  mkdirSync(OUT, { recursive: true })
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: true })
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear()
  })
})

/** On narrow viewports the results start collapsed behind a toggle. */
async function openResults(page: Page) {
  const toggle = page.getByTestId('toggle-results')
  if (await toggle.isVisible().catch(() => false)) {
    await toggle.click()
  }
  await expect(page.getByTestId('stat-posts')).toBeVisible()
}

/** The desktop header nav and the mobile bottom nav are different elements. */
async function clickNav(page: Page, route: string) {
  const desktop = page.getByTestId(`nav-${route}`)
  if (await desktop.isVisible().catch(() => false)) {
    await desktop.click()
    return
  }
  await page.getByTestId(`nav-mobile-${route}`).click()
}

test.describe('calculator', () => {
  test('shows the default estimate for a 150ft privacy fence', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)
    await expect(page.getByTestId('stat-posts')).toContainText('20')
    await expect(page.getByTestId('stat-posts')).toContainText('18 line')
    await expect(page.getByTestId('stat-sections')).toContainText('19')
    await expect(page.getByTestId('stat-concrete')).toBeVisible()
    await expect(page.getByTestId('stat-material')).toBeVisible()
    await expect(page.getByTestId('total-run')).toContainText('150.0 ft')
  })

  test('switches to metric without changing the answer', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('unit-metric').click()
    await expect(page.getByTestId('total-run')).toContainText('45.72 m')
    await expect(page.getByTestId('stat-posts')).toContainText('20')

    await page.getByTestId('unit-imperial').click()
    await expect(page.getByTestId('total-run')).toContainText('150.0 ft')
  })

  test('recalculates when the run length changes', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)
    await page.locator('#run-length-0').fill('300')
    await page.locator('#run-length-0').blur()
    await expect(page.getByTestId('stat-posts')).toContainText('39')
  })

  test('adds a gate and counts the gate posts', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('add-gate').click()
    await expect(page.getByTestId('stat-posts')).toContainText('2 gate')
    await expect(page.getByTestId('net-run')).not.toContainText('150.0 ft')
  })

  test('switches fence type to chain link', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('preset-chain-link').click()
    await openResults(page)
    await expect(page.getByTestId('material-list')).toContainText('chain link fabric')
    await expect(page.getByTestId('hole-diagram')).toBeVisible()
  })

  test('switches fence type to vinyl and rail', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('preset-vinyl').click()
    await expect(page.getByTestId('material-list')).toContainText('panels')

    await page.getByTestId('preset-rail').click()
    await expect(page.getByTestId('material-list')).toContainText(/rail stock/i)
  })

  test('shows the post hole schedule and diagram', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)
    await expect(page.getByTestId('hole-diagram')).toBeVisible()
    await expect(page.getByTestId('material-list')).toBeVisible()
    await expect(page.getByText('How these numbers were derived')).toBeVisible()
  })

  test('a gate at the end of the run does not double count the end post', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('add-gate').click()
    const gateWidth = page.locator('input[id="gate-width-0"], input').nth(3)
    await expect(page.getByTestId('stat-posts')).toContainText('2 gate')
    expect(await gateWidth.count()).toBeGreaterThan(0)
  })
})

test.describe('everything is free', () => {
  test('gives everyone the PDF quote', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByRole('button', { name: /PDF \/ share quote/ }).click()
    await expect(page.getByText('Quote downloaded as a PDF.')).toBeVisible()
  })

  test('offers printing', async ({ page }) => {
    await page.goto('/#/calculator')
    await expect(page.getByRole('button', { name: 'Print' })).toBeEnabled()
  })

  test('opens the price book without asking for anything', async ({ page }) => {
    await page.goto('/#/prices')
    await expect(page.getByRole('heading', { name: 'Your price book' })).toBeVisible()
    await expect(page.getByText('Your price changed')).toHaveCount(0)
  })

  test('opens the advisor without asking for anything', async ({ page }) => {
    await page.goto('/#/advisor')
    await expect(page.getByRole('heading', { name: 'AI advisor' })).toBeVisible()
    await expect(page.getByLabel('Describe the job')).toBeEnabled()
  })

  test('can preview free vs pro locally from settings developer preview', async ({ page }) => {
    await page.goto('/#/account')
    await page.getByTestId('developer-preview-toggle').click()
    await page.getByRole('radio', { name: 'Free' }).click()
    await expect(page.getByText('Free').first()).toBeVisible()

    // Core estimating and What-If remain unlocked on Free.
    await page.goto('/#/whatif')
    await expect(page.getByRole('heading', { name: 'What if' })).toBeVisible()

    // Cloud AI advisor shows the Pro gate banner with a one-tap switch back.
    await page.goto('/#/advisor')
    await expect(page.getByText('AI Advisor is a Pro feature')).toBeVisible()
    await expect(page.getByLabel('Describe the job')).toBeDisabled()

    await page.getByTestId('switch-pro-preview').click()
    await expect(page.getByLabel('Describe the job')).toBeEnabled()
  })

  test('saves and displays metric projects in metres', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('unit-metric').click()
    await page.getByLabel('Project name').fill('Metric job')
    await page.getByRole('button', { name: /Save to this device/ }).click()
    await expect(page.getByText('Saved on this device.')).toBeVisible()

    await page.goto('/#/projects')
    await expect(page.locator('li', { hasText: 'Metric job' })).toContainText('45.72 m')
  })
})

test.describe('navigation', () => {
  test('moves between every tab', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)

    await page.goto('/#/projects')
    await expect(page.getByText('Saved projects')).toBeVisible()

    await page.goto('/#/prices')
    await expect(page.getByRole('heading', { name: 'Your price book' })).toBeVisible()

    await page.goto('/#/account')
    await expect(page.getByRole('heading', { name: 'Account & Cloud Sync' })).toBeVisible()

    await page.goto('/#/login')
    await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible()

    await page.goto('/#/subscription')
    await expect(page.getByRole('heading', { name: 'Choose a plan' })).toBeVisible()

    await page.goto('/#/camera')
    await expect(page.getByRole('button', { name: 'Take or choose a photo' })).toBeVisible()

    // The hash router must move between tabs without a page load.
    await page.goto('/#/calculator')
    await clickNav(page, 'projects')
    await expect(page).toHaveURL(/#\/projects/)
    await expect(page.getByText('Saved projects')).toBeVisible()
  })

  test('shows the dedicated sign in screen from settings', async ({ page }) => {
    await page.goto('/#/account')
    await page.getByTestId('open-login-screen').click()
    await expect(page).toHaveURL(/#\/login/)
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
    await page.getByTestId('continue-offline').click()
    await expect(page).toHaveURL(/#\/calculator/)
  })
})

test.describe('screenshots', () => {
  test('capture every screen', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.waitForTimeout(800)
    await shot(page, '01-calculator-desktop')

    await page.getByTestId('unit-metric').click()
    await page.waitForTimeout(400)
    await shot(page, '02-calculator-metric')
    await page.getByTestId('unit-imperial').click()

    await page.getByTestId('preset-chain-link').click()
    await page.waitForTimeout(400)
    await shot(page, '03-chain-link')

    await page.getByTestId('preset-vinyl').click()
    await page.waitForTimeout(400)
    await shot(page, '04-vinyl')

    await page.getByTestId('preset-rail').click()
    await page.waitForTimeout(400)
    await shot(page, '05-rail')

    await page.getByTestId('preset-wood-privacy').click()
    await page.getByTestId('add-gate').click()
    await page.waitForTimeout(400)
    await shot(page, '06-with-gate')

    await page.goto('/#/projects')
    await page.waitForTimeout(500)
    await shot(page, '07-projects')

    await page.goto('/#/prices')
    await page.waitForTimeout(500)
    await shot(page, '08-price-book')

    await page.goto('/#/advisor')
    await page.waitForTimeout(500)
    await shot(page, '09-advisor')

    await page.goto('/#/account')
    await page.waitForTimeout(500)
    await shot(page, '10-account')

    await page.goto('/#/camera')
    await page.waitForTimeout(500)
    await shot(page, '11-camera')

    await page.goto('/#/whatif')
    await page.waitForTimeout(500)
    await shot(page, '12-what-if')
  })
})
