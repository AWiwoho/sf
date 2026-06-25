/**
 * @apps
 *
 * Tests for managing existing apps: duplicate, delete, export, share.
 *
 * Each test creates its own app via the UI, performs the action under test,
 * and verifies the result. Cleanup happens as part of each test flow or via
 * the delete action itself.
 */
import { expect, test } from '@playwright/test'
import { AppsListPage } from '../../pages/apps/apps-list.page.js'
import { AppEditorPage } from '../../pages/apps/app-editor.page.js'

test.describe('Manage Apps', () => {
  let appsPage: AppsListPage

  test.beforeEach(async ({ page }) => {
    appsPage = new AppsListPage(page)
    await appsPage.navigate()
  })

  // ─── Duplicate ───────────────────────────────────────────────────────────

  test('should duplicate an existing app @apps', async ({ page }) => {
    const appName = await appsPage.createApp('Chatbot', 'PW Dup')
    await expect(page).toHaveURL(/\/app\/[^/]+/)

    // Go back to apps list
    await appsPage.navigate()
    await expect(appsPage.appCardByName(appName)).toBeVisible()

    await appsPage.openAppMenu(appName)
    await appsPage.clickMenuItem(/duplicate/i)

    // A copy of the app should appear (Dify names it "Copy of ...")
    await expect(page.getByText(`Copy of ${appName}`)).toBeVisible({ timeout: 15_000 })
  })

  // ─── Delete ───────────────────────────────────────────────────────────────

  test('should delete an app and remove it from the list @apps', async ({ page }) => {
    const appName = await appsPage.createApp('Chatbot', 'PW Del')
    await appsPage.navigate()
    await expect(appsPage.appCardByName(appName)).toBeVisible()

    await appsPage.openAppMenu(appName)
    await appsPage.clickMenuItem(/delete/i)

    // Confirm deletion in the dialog
    const confirmButton = page.getByRole('button', { name: /delete|confirm/i }).last()
    await expect(confirmButton).toBeVisible()

    // Some Dify versions require typing the app name to confirm
    const confirmInput = page.getByPlaceholder(appName)
    if (await confirmInput.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await confirmInput.fill(appName)
    }

    await confirmButton.click()

    // The app card should no longer be visible
    await expect(appsPage.appCardByName(appName)).not.toBeVisible({ timeout: 15_000 })
  })

  // ─── Export ───────────────────────────────────────────────────────────────

  test('should export an app as a DSL file @apps', async ({ page }) => {
    const appName = await appsPage.createApp('Workflow', 'PW Exp')
    await appsPage.navigate()
    await expect(appsPage.appCardByName(appName)).toBeVisible()

    // Capture download event
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      (async () => {
        await appsPage.openAppMenu(appName)
        await appsPage.clickMenuItem(/export/i)
      })(),
    ])

    expect(download.suggestedFilename()).toMatch(/\.yml$|\.yaml$/)
  })

  // ─── Share / Web App ─────────────────────────────────────────────────────

  test('should open the share dialog for a chatbot app @apps', async ({ page }) => {
    const appName = await appsPage.createApp('Chatbot', 'PW Share')
    await appsPage.navigate()
    await expect(appsPage.appCardByName(appName)).toBeVisible()

    await appsPage.openAppMenu(appName)
    await appsPage.clickMenuItem(/share|web app/i)

    // A share dialog or panel should appear
    await expect(
      page.getByRole('dialog').or(page.getByText(/share link|web app url|public url/i)),
    ).toBeVisible({ timeout: 10_000 })
  })

  // ─── Publish ──────────────────────────────────────────────────────────────

  test('should publish a chatbot app @apps', async ({ page }) => {
    const editorPage = new AppEditorPage(page)

    // Create the app — lands on editor directly
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Chatbot')
    const name = `PW Pub ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()
    await editorPage.expectOnEditor()

    // Publish
    await editorPage.clickPublish()
    await editorPage.confirmPublish()

    // After publish, a success indicator or updated status should be visible
    await expect(
      page.getByText(/published|updated|live/i).or(
        page.getByRole('button', { name: /published/i }),
      ),
    ).toBeVisible({ timeout: 20_000 })
  })
})
