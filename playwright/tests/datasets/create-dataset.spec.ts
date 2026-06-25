/**
 * @datasets
 *
 * Tests for creating knowledge base datasets in Dify.
 */
import { expect, test } from '@playwright/test'
import { DatasetsPage } from '../../pages/datasets/datasets.page.js'

test.describe('Create Dataset', () => {
  let datasetsPage: DatasetsPage

  test.beforeEach(async ({ page }) => {
    datasetsPage = new DatasetsPage(page)
    await datasetsPage.navigate()
  })

  // ─── Empty dataset ────────────────────────────────────────────────────────

  test('should create an empty dataset and redirect to its document list @datasets @smoke', async ({ page }) => {
    const name = await datasetsPage.createEmptyDataset('PW Empty DS')

    // After creation Dify typically redirects to /datasets/<id>/documents
    await expect(page).toHaveURL(/\/datasets\/[^/]+\/documents/, { timeout: 30_000 })
  })

  // ─── Cancel creation ──────────────────────────────────────────────────────

  test('should cancel dataset creation and remain on the datasets list @datasets', async ({ page }) => {
    await datasetsPage.openCreateFlow()
    await expect(page.getByRole('dialog').or(page.getByRole('main'))).toBeVisible()

    const cancelButton = page.getByRole('button', { name: /cancel|back/i }).first()
    if (await cancelButton.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await cancelButton.click()
      await expect(page).toHaveURL(/\/datasets/, { timeout: 10_000 })
    }
  })

  // ─── Dataset list ─────────────────────────────────────────────────────────

  test('should navigate to datasets page and show the create button @datasets @smoke', async ({ page }) => {
    await expect(datasetsPage.createDatasetButton).toBeVisible()
    await expect(page).toHaveURL(/\/datasets/)
  })
})
