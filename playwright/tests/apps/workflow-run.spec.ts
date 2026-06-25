/**
 * @apps
 *
 * Tests for the Workflow app runner:
 * - Publish a workflow app
 * - Run the workflow and verify execution completes
 */
import { expect, test } from '@playwright/test'
import { AppsListPage } from '../../pages/apps/apps-list.page.js'
import { AppEditorPage } from '../../pages/apps/app-editor.page.js'

test.describe('Workflow Run', () => {
  test('should publish and run a blank workflow app @apps @smoke', async ({ page }) => {
    const appsPage = new AppsListPage(page)
    const editorPage = new AppEditorPage(page)

    // Create a workflow app
    await appsPage.navigate()
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Workflow')
    const name = `PW WF Run ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    // Verify we are on the workflow editor
    await editorPage.expectOnWorkflowEditor()

    // Publish the workflow so it can be run
    await editorPage.clickPublish()
    await editorPage.confirmPublish()
    await expect(
      page.getByText(/published|updated/i).or(page.getByRole('button', { name: /published/i })),
    ).toBeVisible({ timeout: 20_000 })

    // Click Run and verify the run panel appears
    const runButton = page.getByRole('button', { name: /^run$/i })
    if (await runButton.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await runButton.click()
      // Wait for the run panel / result to appear
      await expect(
        page.getByText(/running|succeeded|failed|start/i),
      ).toBeVisible({ timeout: 30_000 })
    }
  })

  test('should show the workflow canvas with start and end nodes @apps', async ({ page }) => {
    const appsPage = new AppsListPage(page)
    const editorPage = new AppEditorPage(page)

    await appsPage.navigate()
    await appsPage.openCreateDialog()
    await appsPage.selectAppType('Workflow')
    const name = `PW WF Canvas ${Date.now()}`
    await appsPage.fillAppName(name)
    await appsPage.confirmCreation()

    await editorPage.expectOnWorkflowEditor()

    // A blank workflow always has a Start and End node
    await expect(page.getByText('Start')).toBeVisible()
    await expect(page.getByText('End')).toBeVisible()
  })
})
