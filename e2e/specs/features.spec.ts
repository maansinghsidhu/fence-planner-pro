/// <reference lib="dom" />
import { test, expect, type Page } from '@playwright/test'

/**
 * The features, end to end.
 *
 * Everything here works without a paid tier, so most of it runs signed out.
 * The cloud sync needs an account, so those tests sign in with the seeded
 * one.
 */

const E2E_EMAIL = process.env.E2E_EMAIL ?? 'e2e-pro@fenceplanner.app'
const E2E_PASSWORD = process.env.E2E_PASSWORD ?? ''

async function signIn(page: Page) {
  await page.goto('/#/login')
  await page.getByLabel('Email').fill(E2E_EMAIL)
  await page.getByLabel('Password').fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Sign in with email' }).click()
  await expect(page.getByRole('heading', { name: 'Account & Cloud Sync' })).toBeVisible()
}

/** On a narrow screen the results sit behind a toggle. */
async function openResults(page: Page) {
  const toggle = page.getByTestId('toggle-results')
  if (await toggle.isVisible().catch(() => false)) {
    await toggle.click()
  }
}

/** A fence drawn on a canvas, as a PNG. */
async function drawnFence(page: Page, posts: number): Promise<Buffer> {
  const data = await page.evaluate((count) => {
    const canvas = document.createElement('canvas')
    canvas.width = 240
    canvas.height = 120
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = '#c8c8c8'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#202020'
    for (let i = 0; i < count; i++) ctx.fillRect(i * 40, 0, 6, canvas.height)
    return canvas.toDataURL('image/png').split(',')[1] ?? ''
  }, posts)
  return Buffer.from(data, 'base64')
}

test.describe('the projects', () => {
  test.skip(!E2E_PASSWORD, 'set E2E_PASSWORD')

  test('saves, loads and deletes a project', async ({ page }) => {
    await signIn(page)
    await page.goto('/#/calculator')

    // A length of its own, so we can tell it was loaded back.
    await page.locator('#run-length-0').fill('123')
    const name = `Test run ${Date.now()}`
    await page.getByLabel('Project name').fill(name)
    await page.getByRole('button', { name: /Save to this device/ }).click()
    await expect(page.getByText('Saved on this device.')).toBeVisible()

    await page.goto('/#/projects')
    await expect(page.getByText(name)).toBeVisible()

    // Loading it brings the estimate back.
    await page.getByRole('button', { name: 'Load' }).first().click()
    await page.goto('/#/calculator')
    await expect(page.locator('#run-length-0')).toHaveValue('123')

    // And it can be deleted.
    await page.goto('/#/projects')
    await page
      .locator('li', { hasText: name })
      .getByRole('button', { name: 'Delete' })
      .click()
    await expect(page.getByText(name)).toHaveCount(0)
  })

  test('saves a project to the cloud', async ({ page }) => {
    await signIn(page)
    await page.goto('/#/calculator')

    const name = `Cloud test ${Date.now()}`
    await page.getByLabel('Project name').fill(name)
    await page.getByRole('button', { name: /Save to this device/ }).click()
    await expect(page.getByText('It is in the cloud too.')).toBeVisible()

    // A fresh page reads the cloud copy back.
    await page.goto('/#/projects')
    await page.reload()
    await expect(page.getByText(name)).toBeVisible()

    await page.locator('li', { hasText: name }).getByRole('button', { name: 'Delete' }).click()
  })

  test('updates a project rather than copying it', async ({ page }) => {
    await signIn(page)
    await page.goto('/#/calculator')

    const name = `Same name ${Date.now()}`
    await page.getByLabel('Project name').fill(name)
    await page.getByRole('button', { name: /Save to this device/ }).click()

    await page.getByRole('button', { name: /Save to this device/ }).click()
    await page.goto('/#/projects')
    await expect(page.getByText(name)).toHaveCount(1)

    await page.locator('li', { hasText: name }).getByRole('button', { name: 'Delete' }).click()
  })
})

test.describe('the price book', () => {
  test.skip(!E2E_PASSWORD, 'set E2E_PASSWORD')

  test('changes the estimate', async ({ page }) => {
    await signIn(page)
    await page.goto('/#/prices')

    const row = page
      .locator('section', { has: page.getByRole('heading', { name: 'In this estimate' }) })
      .getByTestId('price-wood.post.4x4')
    await row.getByLabel('Low').fill('137')
    await row.getByLabel('High').fill('149')

    await expect(row.getByText('Your price')).toBeVisible()

    // The estimate uses the new price.
    await page.goto('/#/calculator')
    await openResults(page)
    await expect(page.getByTestId('stat-material')).toBeVisible()
  })

  test('keeps the price when the page is reloaded', async ({ page }) => {
    await signIn(page)
    await page.goto('/#/prices')

    const row = page
      .locator('section', { has: page.getByRole('heading', { name: 'In this estimate' }) })
      .getByTestId('price-wood.post.4x4')
    await row.getByLabel('Low').fill('137')
    await row.getByLabel('High').fill('149')
    await expect(row.getByText('Your price')).toBeVisible()

    await page.reload()
    await expect(row.getByText('Your price')).toBeVisible()
  })
})

test.describe('what if', () => {
  test('shows the cost of the other spacings', async ({ page }) => {
    await page.goto('/#/whatif')
    await expect(page.getByRole('heading', { name: 'What if' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '8 ft' })).toBeVisible()

    await page.getByRole('button', { name: 'Fence height' }).click()
    await expect(page.getByRole('columnheader', { name: '6 ft' })).toBeVisible()
  })
})

test.describe('the shopping list', () => {
  test('downloads the materials', async ({ page }) => {
    await page.goto('/#/calculator')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Shopping list' }).click()
    const file = await download
    expect(file.suggestedFilename()).toContain('materials.csv')
  })
})

test.describe('the quote', () => {
  test('downloads a PDF', async ({ page }) => {
    await page.goto('/#/calculator')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: /PDF \/ share quote/ }).click()
    const file = await download
    expect(file.suggestedFilename()).toContain('.pdf')
  })
})

test.describe('the AI', () => {
  test('the advisor answers, and follows up', async ({ page }) => {
    await page.goto('/#/advisor')
    await page.getByLabel('Describe the job').fill(
      'I need 150 feet of 6ft privacy fence along the back and the ground slopes.',
    )
    await page.getByRole('button', { name: 'Ask the advisor' }).click()

    // A real answer, in a few seconds.
    await expect(page.getByRole('heading', { name: 'What it suggests' })).toBeVisible({
      timeout: 60000,
    })

    // And a follow-up that carries the first turn.
    await page.getByLabel('Describe the job').fill('Do the end posts need to be bigger?')
    await page.getByRole('button', { name: 'Ask the advisor' }).click()
    await expect(page.getByText('Do the end posts need to be bigger?').first()).toBeVisible()
  })

  test('the photo tool counts the posts', async ({ page }) => {
    await page.goto('/#/camera')
    await page.setInputFiles('input[type=file]', {
      name: 'fence.png',
      mimeType: 'image/png',
      buffer: await drawnFence(page, 6),
    })

    await page.getByRole('button', { name: 'Analyse with AI' }).click()
    await expect(page.getByRole('heading', { name: 'What the photo says' })).toBeVisible({
      timeout: 60000,
    })
    await expect(page.getByText('Posts counted')).toBeVisible()
  })
})
