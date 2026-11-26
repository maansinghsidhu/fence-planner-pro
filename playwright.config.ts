import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e/specs',
  outputDir: './e2e/.artifacts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  // The tests run against the built app, exactly as it is served in
  // production. Playwright starts the preview server itself, so the suite
  // never runs against a stale build or a server left over from last time.
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: [
        // Google answers with Alt-Svc: h3, so Chromium tries HTTP/3 for
        // Firebase after the first response. UDP 443 is black holed on this
        // network and the request then hangs instead of failing. HTTP/2 is
        // fine.
        '--disable-quic',
      ],
    },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      // The purchase flow needs a signed in account, so it runs once.
      testIgnore: /pro\.spec\.ts/,
    },
    {
      name: 'screenshots',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 1100 },
      },
      testIgnore: /pro\.spec\.ts/,
    },
  ],
})
