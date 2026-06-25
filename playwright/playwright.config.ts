import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Load .env from the playwright/ directory
dotenv.config({ path: path.resolve(__dirname, '.env') })

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'
const authFile = path.resolve(__dirname, '.auth/admin.json')

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 1,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
  ],

  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    locale: 'en-US',
  },

  projects: [
    // --- Setup project: authenticate once and save storage state ---
    {
      name: 'setup',
      testMatch: '**/global-setup.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },

    // --- Unauthenticated tests (smoke, auth) ---
    {
      name: 'chromium-unauthenticated',
      testMatch: [
        '**/auth/login.spec.ts',
        '**/smoke/smoke.spec.ts',
      ],
      use: { ...devices['Desktop Chrome'] },
    },

    // --- Authenticated tests (apps, datasets, settings) ---
    {
      name: 'chromium',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: authFile,
      },
      testIgnore: [
        '**/auth/login.spec.ts',
        '**/smoke/smoke.spec.ts',
        '**/global-setup.spec.ts',
      ],
    },
  ],
})
