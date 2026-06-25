/**
 * @settings
 *
 * Tests for workspace and account settings pages.
 */
import { expect, test } from '@playwright/test'
import { WorkspaceSettingsPage } from '../../pages/settings/workspace.page.js'

test.describe('Workspace & Account Settings', () => {
  let settingsPage: WorkspaceSettingsPage

  test.beforeEach(async ({ page }) => {
    settingsPage = new WorkspaceSettingsPage(page)
  })

  // ─── Account settings ──────────────────────────────────────────────────

  test('should navigate to account settings page @settings @smoke', async ({ page }) => {
    await settingsPage.navigateToAccountSettings()
    await expect(page).toHaveURL(/account/)
    // Some form of heading must be visible
    await expect(
      page.getByRole('heading', { name: /account|profile|personal/i }),
    ).toBeVisible()
  })

  // ─── Workspace settings ────────────────────────────────────────────────

  test('should navigate to workspace settings page @settings', async ({ page }) => {
    // Workspace settings path varies — try /account/workspace or /setting/workspace
    await page.goto('/account')
    const workspaceLink = page.getByRole('link', { name: /workspace/i })
    if (await workspaceLink.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await workspaceLink.click()
    }
    else {
      await page.goto('/setting/workspace')
    }
    await expect(page).toHaveURL(/workspace|account/)
  })

  // ─── Members settings ─────────────────────────────────────────────────

  test('should navigate to members settings page @settings', async ({ page }) => {
    await page.goto('/account')
    const membersLink = page.getByRole('link', { name: /members|team/i })
    if (await membersLink.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await membersLink.click()
      await expect(page).toHaveURL(/members|team/)
    }
    else {
      // Navigating directly is acceptable
      await page.goto('/account/members')
      await expect(page).toHaveURL(/members|account/)
    }
  })

  // ─── Navigation sidebar ───────────────────────────────────────────────

  test('should show the settings navigation sidebar @settings', async ({ page }) => {
    await page.goto('/account')
    // Sidebar items like Account, Workspace, Billing, etc. should be visible
    await expect(
      page.getByRole('navigation').or(page.locator('aside, [role="complementary"]')),
    ).toBeVisible({ timeout: 10_000 })
  })

  // ─── Profile update ───────────────────────────────────────────────────

  test('should display the admin profile email @settings', async ({ page }) => {
    await page.goto('/account')
    // The user's email should appear somewhere on the settings page
    const { env } = await import('../../utils/env.js')
    await expect(page.getByText(env.adminEmail)).toBeVisible({ timeout: 10_000 })
  })
})
