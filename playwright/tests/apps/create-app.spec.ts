/**
 * @apps
 *
 * Tests for creating every Dify app type from the apps console.
 * All tests use the pre-authenticated project storageState.
 */
import { expect, test } from '@playwright/test'
import { AppEditorPage } from '../../pages/apps/app-editor.page.js'
import { AppsListPage } from '../../pages/apps/apps-list.page.js'

test.describe('Create App', () => {
  let appsPage: AppsListPage
  let editorPage: AppEditorPage

  test.beforeEach(async ({ page }) => {
    appsPage = new AppsListPage(page)
    editorPage = new AppEditorPage(page)
    await appsPage.navigate()
  })

  // ─── Chatbot ─────────────────────────────────────────────────────────────

  test('should create a Chatbot app and open configuration @apps @smoke', async ({ page }) => {
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Chatbot')
    const name = `PW Chatbot ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    await editorPage.expectOnConfigurationPage()
    await editorPage.expectText(/Orchestrate/)
  })

  // ─── Workflow ─────────────────────────────────────────────────────────────

  test('should create a Workflow app and open the workflow editor @apps @smoke', async ({ page }) => {
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Workflow')
    const name = `PW Workflow ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    await editorPage.expectOnWorkflowEditor()
  })

  // ─── Agent ───────────────────────────────────────────────────────────────

  test('should create an Agent app and open configuration @apps', async ({ page }) => {
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Agent')
    const name = `PW Agent ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    await editorPage.expectOnEditor()
  })

  // ─── Chatflow ─────────────────────────────────────────────────────────────

  test('should create a Chatflow app and open the workflow editor @apps', async ({ page }) => {
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Chatflow')
    const name = `PW Chatflow ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    await editorPage.expectOnWorkflowEditor()
  })

  // ─── Text Generator ──────────────────────────────────────────────────────

  test('should create a Text Generator app and open configuration @apps', async ({ page }) => {
    await appsPage.openCreateDialog()

    // Text Generator may be under "More basic app types" toggle
    const moreButton = page.getByRole('button', { name: /more basic app types/i })
    if (await moreButton.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await moreButton.click()
    }

    await appsPage.selectAppType('Text Generator')
    const name = `PW TextGen ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    await editorPage.expectOnEditor()
  })

  // ─── Name validation ─────────────────────────────────────────────────────

  test('should keep Create button disabled when app name is empty @apps', async ({ page }) => {
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Chatbot')

    // Ensure the name field is empty
    await page.getByPlaceholder("Give your app a name").clear()

    const createButton = page
      .getByRole('button', { name: /^Create(?:\s|$)/ })
      .last()

    await expect(createButton).toBeDisabled()
  })

  // ─── Cancel creation ─────────────────────────────────────────────────────

  test('should cancel app creation and return to apps list @apps', async ({ page }) => {
    await appsPage.openCreateDialog()
    await expect(page.getByRole('dialog')).toBeVisible()

    const cancelButton = page.getByRole('button', { name: /cancel|close/i }).first()
    await cancelButton.click()

    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page).toHaveURL(/\/apps/)
  })
})
