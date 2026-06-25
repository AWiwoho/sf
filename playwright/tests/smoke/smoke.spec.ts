/**
 * @smoke
 *
 * Fast sanity checks that cover the most critical user-facing surfaces.
 * These tests run WITHOUT a pre-authenticated session and verify that the
 * application is reachable and behaves correctly for anonymous users.
 */
import { expect, test } from '@playwright/test'

test.describe('Smoke — Unauthenticated Access', () => {
  // ─── Redirect to sign-in ─────────────────────────────────────────────────

  test('unauthenticated user visiting /apps should be redirected to sign-in @smoke', async ({ page }) => {
    await page.goto('/apps')
    await expect(page).toHaveURL(/signin|login/, { timeout: 20_000 })
  })

  test('unauthenticated user visiting / should land on sign-in @smoke', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/signin|login|apps/, { timeout: 20_000 })
  })

  test('unauthenticated user visiting /datasets should be redirected @smoke', async ({ page }) => {
    await page.goto('/datasets')
    await expect(page).toHaveURL(/signin|login/, { timeout: 20_000 })
  })

  // ─── Sign-in page health ─────────────────────────────────────────────────

  test('sign-in page should render email and password fields @smoke', async ({ page }) => {
    await page.goto('/signin')
    await expect(page.getByLabel('Email').or(page.getByPlaceholder(/email/i))).toBeVisible()
    await expect(page.getByLabel('Password').or(page.getByPlaceholder(/password/i))).toBeVisible()
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
  })

  // ─── Favicon / page title ────────────────────────────────────────────────

  test('sign-in page should have a non-empty title @smoke', async ({ page }) => {
    await page.goto('/signin')
    const title = await page.title()
    expect(title.length).toBeGreaterThan(0)
  })
})

test.describe('Smoke — Authenticated Entry', () => {
  // These tests use the project storageState (pre-authenticated).
  // They are in a separate describe block; add them to the "chromium" project
  // by running: npx playwright test --project=chromium smoke/

  test('authenticated user should see the apps console @smoke', async ({ page }) => {
    await page.goto('/apps')
    await expect(page).toHaveURL(/\/apps/, { timeout: 30_000 })
    // The create-app button confirms we are on the console and not redirected
    await expect(page.getByRole('button', { name: /create app/i })).toBeVisible()
  })

  test('authenticated user should see the knowledge base link @smoke', async ({ page }) => {
    await page.goto('/apps')
    await expect(page.getByRole('link', { name: /knowledge|dataset/i }).first()).toBeVisible()
  })

  test('authenticated user should see the Tools link @smoke', async ({ page }) => {
    await page.goto('/apps')
    await expect(page.getByRole('link', { name: /tools/i }).first()).toBeVisible()
  })
})
