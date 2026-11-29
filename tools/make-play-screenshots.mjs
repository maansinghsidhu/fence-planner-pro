/**
 * Take the Play Store screenshots.
 *
 * Play wants 1080x1920, which is a phone held upright. The tests take their
 * own pictures at whatever size the test wanted, so these are taken again in
 * a phone window at the right shape.
 *
 * The screens to take are in play-shots.json next to this file. Each one
 * names a route and the steps to get the screen into the state worth
 * photographing.
 *
 *   node tools/make-play-screenshots.mjs
 */
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(HERE, '..', 'store', 'play')
const APP = process.env.APP_URL ?? 'http://127.0.0.1:4173'

mkdirSync(OUT, { recursive: true })

const shots = JSON.parse(readFileSync(resolve(HERE, 'play-shots.json'), 'utf8'))

const browser = await chromium.launch()
// A phone held upright, at the density Play asks for. 360 by 640 points
// at three times makes the 1080 by 1920 pixels Play wants, and the app lays
// itself out as a phone rather than as a wide page.
const page = await browser.newPage({
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 3,
})

for (const shot of shots) {
  await page.goto(`${APP}/#/${shot.route}`)
  await page.waitForTimeout(shot.wait ?? 900)

  for (const step of shot.steps ?? []) {
    if (step.click) {
      const target = page.getByTestId(step.click)
      if (await target.isVisible().catch(() => false)) {
        await target.click()
        await page.waitForTimeout(step.after ?? 400)
      }
    }
    if (step.fill) {
      const target = page.getByTestId(step.fill)
      await target.fill(step.value ?? '')
      await page.waitForTimeout(step.after ?? 400)
    }
    if (step.waitFor) {
      await page.getByTestId(step.waitFor).waitFor({ timeout: 10_000 }).catch(() => {})
      await page.waitForTimeout(step.after ?? 300)
    }
  }

  await page.screenshot({
    path: resolve(OUT, `${shot.name}.png`),
    clip: { x: 0, y: 0, width: 360, height: 640 },
  })
  console.log(`${shot.name}.png`)
}

await browser.close()
