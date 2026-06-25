import type { Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { BasePage } from '../base.page.js'

/**
 * DatasetsPage — interactions with the Dify Knowledge Base section (/datasets).
 */
export class DatasetsPage extends BasePage {
  readonly createDatasetButton: Locator
  readonly datasetCards: Locator

  constructor(page: Page) {
    super(page)
    this.createDatasetButton = page.getByRole('button', { name: /create knowledge/i })
    this.datasetCards = page.locator('[data-testid="dataset-card"], .dataset-card')
  }

  /** Navigate to the datasets page. */
  async navigate(): Promise<void> {
    await this.goto('/datasets')
    await expect(this.createDatasetButton).toBeVisible()
  }

  /** Click the "Create knowledge" button to start dataset creation. */
  async openCreateFlow(): Promise<void> {
    await this.createDatasetButton.click()
  }

  /**
   * Complete the empty-dataset creation flow:
   * 1. Click create
   * 2. Choose "Empty dataset" (skip file upload)
   * 3. Fill the name
   * 4. Submit
   *
   * Returns the name used.
   */
  async createEmptyDataset(namePrefix = 'PW Dataset'): Promise<string> {
    const name = `${namePrefix} ${Date.now()}`
    await this.openCreateFlow()

    // Select "Empty dataset" option if it exists (some Dify versions show this)
    const emptyOption = this.page.getByText(/empty dataset/i)
    if (await emptyOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await emptyOption.click()
    }

    // Fill the name
    const nameInput = this.page.getByPlaceholder(/knowledge name|dataset name/i)
    await expect(nameInput).toBeVisible()
    await nameInput.fill(name)

    // Confirm
    const nextButton = this.page.getByRole('button', { name: /save|create|next/i }).last()
    await expect(nextButton).toBeEnabled()
    await nextButton.click()

    return name
  }

  /** Find a dataset card by name. */
  datasetCardByName(name: string): Locator {
    return this.page.getByText(name, { exact: true }).first()
  }

  /** Assert a dataset with the given name is visible on the list. */
  async expectDatasetVisible(name: string): Promise<void> {
    await expect(this.datasetCardByName(name)).toBeVisible()
  }
}
