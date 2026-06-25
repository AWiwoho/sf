/**
 * Global setup: authenticate once and persist the browser storage state.
 *
 * This spec is run by the "setup" project in playwright.config.ts before
 * any authenticated test project starts. The saved .auth/admin.json file
 * is then loaded as storageState by all tests in the "chromium" project,
 * so every test starts with a valid session — no per-test login required.
 */
import { expect, test } from '@playwright/test'
import path from 'path'
import { fileURLToPath } from 'url'
import { env } from './utils/env.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const authFile = path.resolve(__dirname, '.auth/admin.json')

test('authenticate admin and save session', async ({ page }) => {
  await page.goto('/signin')

  // Wait for the sign-in form to be ready
  const emailInput = page.getByLabel('Email')
  const passwordInput = page.getByLabel('Password')

  await expect(emailInput).toBeVisible()
  await emailInput.fill(env.adminEmail)
  await passwordInput.fill(env.adminPassword)
  await page.getByRole('button', { name: /sign in/i }).click()

  // Wait until we land on the apps console
  await expect(page).toHaveURL(/\/apps/, { timeout: 30_000 })

  // Persist the authenticated storage state for all subsequent tests
  await page.context().storageState({ path: authFile })
})
