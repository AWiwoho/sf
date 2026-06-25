import type { Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { BasePage } from '../base.page.js'

/**
 * AppsListPage — interactions with the Dify Apps console (/apps).
 *
 * Covers: navigating to the apps list, creating new apps, accessing
 * existing app cards, searching, and app-level context menu actions.
 */
export class AppsListPage extends BasePage {
  readonly createAppButton: Locator
  readonly searchInput: Locator
  readonly appCards: Locator

  constructor(page: Page) {
    super(page)
    this.createAppButton = page.getByRole('button', { name: /create app/i })
    this.searchInput = page.getByPlaceholder(/search/i)
    this.appCards = page.locator('[data-testid="app-card"], .app-card, .group\\/card')
  }

  /** Navigate to the apps console. */
  async navigate(): Promise<void> {
    await this.goto('/apps')
    await expect(this.createAppButton).toBeVisible()
  }

  /** Open the "Create app" dialog. */
  async openCreateDialog(): Promise<void> {
    await this.createAppButton.click()
    await expect(this.page.getByRole('dialog')).toBeVisible()
  }

  /**
   * Select an app type in the creation dialog.
   * @param appType - Visible label of the app type card (e.g. "Chatbot", "Workflow").
   */
  async selectAppType(appType: string): Promise<void> {
    const dialog = this.page.getByRole('dialog')
    const card = dialog.locator(`div:text-is("${appType}")`)
    await expect(card).toBeVisible()
    await card.click()
  }

  /** Fill in the app name in the creation dialog. */
  async fillAppName(name: string): Promise<void> {
    await this.page.getByPlaceholder("Give your app a name").fill(name)
  }

  /** Fill in the optional app description in the creation dialog. */
  async fillAppDescription(description: string): Promise<void> {
    const textarea = this.page.getByPlaceholder(/description/i)
    if (await textarea.isVisible())
      await textarea.fill(description)
  }

  /** Click the confirm/create button in the dialog. */
  async confirmCreation(): Promise<void> {
    const createButton = this.page
      .getByRole('button', { name: /^Create(?:\s|$)/ })
      .last()
    await expect(createButton).toBeEnabled()
    await createButton.click()
  }

  /**
   * Full flow: open dialog → pick type → fill name → confirm.
   * Returns a unique timestamped app name.
   */
  async createApp(appType: string, namePrefix = 'PW Test'): Promise<string> {
    const appName = `${namePrefix} ${Date.now()}`
    await this.openCreateDialog()
    await this.selectAppType(appType)
    await this.fillAppName(appName)
    await this.confirmCreation()
    return appName
  }

  /** Find an app card by its name. */
  appCardByName(name: string): Locator {
    return this.page.getByText(name, { exact: true }).first()
  }

  /** Open the three-dot context menu on an app card by name. */
  async openAppMenu(appName: string): Promise<void> {
    const card = this.appCardByName(appName)
    await card.hover()
    const menuButton = this.page.getByRole('button', { name: /more/i }).first()
    await menuButton.click()
  }

  /** Click a context menu item by its label. */
  async clickMenuItem(label: string | RegExp): Promise<void> {
    await this.page.getByRole('menuitem', { name: label }).click()
  }

  /** Search apps by keyword. */
  async search(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword)
  }
}
