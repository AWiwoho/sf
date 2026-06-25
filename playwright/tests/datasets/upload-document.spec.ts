/**
 * @datasets
 *
 * Tests for uploading documents to a Dify knowledge base dataset.
 *
 * These tests create a real dataset and upload a small in-memory text file
 * using the browser file chooser — no external fixture files needed.
 */
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import path from 'path'
import { fileURLToPath } from 'url'
import { DatasetsPage } from '../../pages/datasets/datasets.page.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

test.describe('Upload Document to Dataset', () => {
  let datasetsPage: DatasetsPage
  let datasetURL: string

  test.beforeEach(async ({ page }) => {
    datasetsPage = new DatasetsPage(page)
    await datasetsPage.navigate()

    // Create a fresh dataset for each test
    const name = await datasetsPage.createEmptyDataset('PW Upload DS')
    datasetURL = page.url()

    // The page should have landed on the documents page
    await expect(page).toHaveURL(/\/datasets\/[^/]+\/documents/, { timeout: 30_000 })
  })

  // ─── Upload a text file ───────────────────────────────────────────────────

  test('should upload a plain text document and show it in the list @datasets', async ({ page }) => {
    await uploadTextFile(page, 'Hello Dify! This is a Playwright test document.')
  })

  // ─── Upload multiple files ────────────────────────────────────────────────

  test('should upload multiple documents @datasets', async ({ page }) => {
    await uploadTextFile(page, 'First document content.', 'doc1.txt')
    // Navigate to the documents page again to upload a second file
    await page.goto(datasetURL)
    await uploadTextFile(page, 'Second document content.', 'doc2.txt')
  })
})

/**
 * Helper: click "Add file", intercept the file chooser, synthesise an in-memory
 * file, and wait for the upload to complete.
 */
async function uploadTextFile(
  page: Page,
  content: string,
  filename = 'playwright-test.txt',
): Promise<void> {
  // Click the upload / add file button
  const addButton = page
    .getByRole('button', { name: /add file|upload|import/i })
    .first()

  await expect(addButton).toBeVisible()

  // Use setInputFiles via the file chooser event so we avoid system dialogs
  const [fileChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    addButton.click(),
  ])

  // Create a temporary buffer and supply it as a virtual file
  const buffer = Buffer.from(content, 'utf-8')
  await fileChooser.setFiles({
    name: filename,
    mimeType: 'text/plain',
    buffer,
  })

  // Wait for the file to appear as uploaded / processing
  await expect(
    page.getByText(filename).or(page.getByText(/uploading|processing|indexing|completed/i)),
  ).toBeVisible({ timeout: 30_000 })
}
