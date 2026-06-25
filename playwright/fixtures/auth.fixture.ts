/**
 * auth.fixture.ts
 *
 * Re-exports the base Playwright `test` enriched with an `authenticatedPage`
 * fixture. This fixture provides a page that is already signed in as the
 * admin user (via the persisted storage state from global-setup.spec.ts).
 *
 * Most authenticated test files should import from this fixture rather than
 * directly from '@playwright/test':
 *
 *   import { test, expect } from '../../fixtures/auth.fixture.js'
 */
import type { Page } from '@playwright/test'
import { test as base } from '@playwright/test'

type AuthFixtures = {
  /** A Playwright Page already in an authenticated admin session. */
  authenticatedPage: Page
}

export const test = base.extend<AuthFixtures>({
  // The storage state is configured at the project level in playwright.config.ts,
  // so the default `page` fixture is already authenticated. This fixture simply
  // re-exposes it under a clearer name for test readability.
  authenticatedPage: async ({ page }, use) => {
    await use(page)
  },
})

export { expect } from '@playwright/test'
