/**
 * app.fixture.ts
 *
 * Provides an `appFixture` that creates a Dify app via the API before each
 * test and deletes it afterwards, keeping tests isolated even if they fail
 * mid-flow.
 *
 * Usage:
 *   import { test, expect } from '../../fixtures/app.fixture.js'
 *
 *   test('my test', async ({ page, createdApp }) => {
 *     await page.goto(`/app/${createdApp.id}/workflow`)
 *     // ...
 *   })
 */
import type { Page } from '@playwright/test'
import { test as base } from '@playwright/test'
import { ApiClient } from '../utils/api-client.js'

type AppMode = 'chat' | 'agent-chat' | 'workflow' | 'completion' | 'advanced-chat'

interface CreatedApp {
  id: string
  name: string
  mode: AppMode
}

type AppFixtures = {
  /** A freshly created test app; automatically deleted after the test. */
  createdApp: CreatedApp
  /** Page with an authenticated session (inherits project storageState). */
  page: Page
}

export const test = base.extend<AppFixtures>({
  createdApp: async ({}, use, testInfo) => {
    const client = new ApiClient()

    // Create an app named after the test so failures are easy to trace
    const safeName = testInfo.title.replace(/[^a-z0-9 ]/gi, '').slice(0, 40)
    const appName = `PW ${safeName} ${Date.now()}`
    const app = await client.createApp({ name: appName, mode: 'workflow' })

    await use({ id: app.id, name: app.name, mode: 'workflow' })

    // Teardown — delete even if the test failed
    await client.deleteApp(app.id).catch((err: unknown) => {
      console.warn(`[app.fixture] cleanup failed for ${app.id}: ${String(err)}`)
    })
  },
})

export { expect } from '@playwright/test'
