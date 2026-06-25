import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { BasePage } from '../base.page.js'

/**
 * WorkspaceSettingsPage — interactions with the Dify workspace settings.
 *
 * Covers account/profile, workspace name, and member management.
 */
export class WorkspaceSettingsPage extends BasePage {
  constructor(page: Page) {
    super(page)
  }

  /** Navigate to workspace account settings. */
  async navigateToAccountSettings(): Promise<void> {
    await this.goto('/account')
    await expect(this.page.getByRole('heading', { name: /account|profile/i })).toBeVisible()
  }

  /** Navigate to workspace general settings. */
  async navigateToWorkspaceSettings(): Promise<void> {
    await this.goto('/account/workspace')
    await expect(this.page.getByRole('heading', { name: /workspace/i })).toBeVisible()
  }

  /** Navigate to the members settings page. */
  async navigateToMembersSettings(): Promise<void> {
    await this.goto('/account/members')
  }

  /** Assert a section heading is visible. */
  async expectSectionVisible(heading: string | RegExp): Promise<void> {
    await expect(this.page.getByRole('heading', { name: heading })).toBeVisible()
  }
}
