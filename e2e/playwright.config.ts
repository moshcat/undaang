import { defineConfig, devices } from '@playwright/test'

const WEB = 'http://localhost:5273'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 3,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: WEB,
    locale: 'id-ID',
    timezoneId: 'Asia/Makassar',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'ponsel',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: 'bun tests/e2e/server.ts',
      cwd: '../backend',
      url: 'http://localhost:3100/health',
      timeout: 120_000,
      // Time for the server to remove its database.
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command: 'bunx vite --port 5273 --strictPort',
      cwd: '../frontend',
      url: WEB,
      env: { API_PROXY_TARGET: 'http://localhost:3100' },
    },
  ],
})
