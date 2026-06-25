import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { BasePage } from '../base.page.js'

/**
 * AppEditorPage — verifications inside the Dify app editor.
 *
 * The editor URL pattern is: /app/<id>/(workflow|configuration)
 */
export class AppEditorPage extends BasePage {
  constructor(page: Page) {
    super(page)
  }

  /** Assert the browser is on a valid app editor URL. */
  async expectOnEditor(): Promise<void> {
    await expect(this.page).toHaveURL(/\/app\/[^/]+\/(workflow|configuration)/)
  }

  /** Assert the browser is specifically on the workflow editor. */
  async expectOnWorkflowEditor(): Promise<void> {
    await expect(this.page).toHaveURL(/\/app\/[^/]+\/workflow/)
  }

  /** Assert the browser is on the chatbot configuration page. */
  async expectOnConfigurationPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/app\/[^/]+\/configuration/)
  }

  /** Assert a text label is visible in the editor panel. */
  async expectText(text: string | RegExp): Promise<void> {
    await expect(this.page.getByText(text)).toBeVisible()
  }

  /** Click the "Publish" button. */
  async clickPublish(): Promise<void> {
    await this.page.getByRole('button', { name: /publish/i }).click()
  }

  /** Confirm publish in any confirmation dialog. */
  async confirmPublish(): Promise<void> {
    const confirmButton = this.page.getByRole('button', { name: /publish/i }).last()
    await expect(confirmButton).toBeEnabled()
    await confirmButton.click()
  }

  /** Click the Run button for workflow apps and wait for completion. */
  async runWorkflow(timeoutMs = 30_000): Promise<void> {
    await this.page.getByRole('button', { name: /run/i }).click()
    // Wait for the run panel to appear
    await expect(
      this.page.getByText(/succeeded|failed|running/i),
    ).toBeVisible({ timeout: timeoutMs })
  }

  /** Extract the current app ID from the URL. */
  getAppIdFromURL(): string {
    const match = this.page.url().match(/\/app\/([^/]+)/)
    if (!match?.[1])
      throw new Error(`Could not extract app ID from URL: ${this.page.url()}`)
    return match[1]
  }
}
