import type { Page } from '@playwright/test'

/**
 * BasePage — shared helpers for all page objects.
 *
 * All page objects extend this class to get common navigation and
 * wait utilities without repeating boilerplate.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** Navigate to the given path relative to baseURL. */
  async goto(path: string): Promise<void> {
    await this.page.goto(path)
  }

  /** Wait for the page to stop loading network activity. */
  async waitForNetworkIdle(): Promise<void> {
    await this.page.waitForLoadState('networkidle')
  }

  /** Reload the current page. */
  async reload(): Promise<void> {
    await this.page.reload()
  }
}
