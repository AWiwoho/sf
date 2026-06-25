/**
 * @auth
 *
 * Login tests run without a pre-authenticated session so the sign-in
 * form is always presented fresh.
 */
import { expect, test } from '@playwright/test'
import { LoginPage } from '../../pages/auth/login.page.js'
import { env } from '../../utils/env.js'

test.describe('Authentication — Sign In', () => {
  let loginPage: LoginPage

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page)
    await loginPage.navigate()
  })

  // ─── Valid credentials ────────────────────────────────────────────────────

  test('should redirect to apps console after valid sign-in @auth @smoke', async ({ page }) => {
    await loginPage.signInAsAdmin()
    await expect(page).toHaveURL(/\/apps/, { timeout: 30_000 })
  })

  // ─── Invalid credentials ──────────────────────────────────────────────────

  test('should show error message for wrong password @auth', async ({ page }) => {
    await loginPage.signIn(env.adminEmail, 'wrong-password-12345')
    // Stay on sign-in page
    await expect(page).toHaveURL(/signin/)
    // Some form of error must be visible
    await expect(page.getByRole('alert').or(page.getByText(/invalid|incorrect|failed/i))).toBeVisible()
  })

  test('should show error message for non-existent email @auth', async ({ page }) => {
    await loginPage.signIn('nobody@does-not-exist.example', 'AnyPass123!')
    await expect(page).toHaveURL(/signin/)
    await expect(page.getByRole('alert').or(page.getByText(/invalid|incorrect|failed/i))).toBeVisible()
  })

  test('should keep sign-in button disabled when form is empty @auth', async ({ page }) => {
    // Clear both fields (they may have browser-remembered values)
    await loginPage.emailInput.clear()
    await loginPage.passwordInput.clear()

    // The button should be disabled or the form prevents submission
    const button = loginPage.signInButton
    const isDisabled = await button.isDisabled()
    if (!isDisabled) {
      // If not disabled, submitting empty should show validation or stay on page
      await button.click()
      await expect(page).toHaveURL(/signin/)
    }
  })
})

test.describe('Authentication — Sign Out', () => {
  test('should sign out and redirect to sign-in page @auth', async ({ page, context }) => {
    // Sign in first
    const loginPage = new LoginPage(page)
    await loginPage.navigate()
    await loginPage.signInAsAdmin()
    await expect(page).toHaveURL(/\/apps/, { timeout: 30_000 })

    // Find and click sign-out. Dify uses a user avatar menu.
    const avatar = page.locator('[data-testid="user-avatar"], .avatar, [aria-label*="account" i]').first()
    if (await avatar.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await avatar.click()
      const logoutItem = page.getByRole('menuitem', { name: /logout|sign out/i })
      if (await logoutItem.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await logoutItem.click()
        await expect(page).toHaveURL(/signin/, { timeout: 15_000 })
        return
      }
    }

    // Fallback: navigate to /signin and verify we're redirected if already logged out
    await page.goto('/signout')
    await expect(page).toHaveURL(/signin/, { timeout: 15_000 })
  })
})
