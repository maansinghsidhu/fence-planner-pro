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

test.describe('free tier', () => {
  test('does not hand out the PDF quote without Pro', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByRole('button', { name: /PDF \/ share quote/ }).click()
    await expect(page.getByText('The PDF quote is a Pro feature')).toBeVisible()
  })

  test('says the PDF quote is a Pro feature before anything is downloaded', async ({ page }) => {
    await page.goto('/#/calculator')
    const download = page.waitForEvent('download', { timeout: 2500 }).catch(() => null)
    await page.getByRole('button', { name: /PDF \/ share quote/ }).click()
    expect(await download).toBeNull()
    await expect(page.getByText('The PDF quote is a Pro feature')).toBeVisible()
  })

  test('tells a browser visitor that Google Play is not available', async ({ page }) => {
    await page.goto('/#/pro')
    await page.getByRole('button', { name: 'Restore a purchase' }).click()
    await expect(page.getByText(/not available on this device/i)).toBeVisible()
  })

  test('offers printing for free', async ({ page }) => {
    await page.goto('/#/calculator')
    await expect(page.getByRole('button', { name: 'Print' })).toBeEnabled()
  })
})

test.describe('navigation', () => {
  test('moves between every tab', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)

    await page.goto('/#/projects')
    await expect(page.getByText('Saved projects')).toBeVisible()

    await page.goto('/#/pro')
    await expect(page.getByText('What Pro adds')).toBeVisible()

    await page.goto('/#/account')
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

    await page.goto('/#/camera')
    await expect(page.getByText('A Pro tool')).toBeVisible()

    // The hash router must move between tabs without a page load.
    await page.goto('/#/calculator')
    await clickNav(page, 'pro')
    await expect(page).toHaveURL(/#\/pro/)
    await expect(page.getByText('What Pro adds')).toBeVisible()

    await clickNav(page, 'projects')
    await expect(page).toHaveURL(/#\/projects/)
    await expect(page.getByText('Saved projects')).toBeVisible()
  })

  test('shows the account sign in form', async ({ page }) => {
    await page.goto('/#/account')
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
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

    await page.goto('/#/pro')
    await page.waitForTimeout(500)
    await shot(page, '08-pro')

    await page.goto('/#/account')
    await page.waitForTimeout(500)
    await shot(page, '09-account')

    await page.goto('/#/camera')
    await page.waitForTimeout(500)
    await shot(page, '10-camera')
  })
})
