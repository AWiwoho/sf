import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { BasePage } from '../base.page.js'
import { env } from '../../utils/env.js'

/**
 * LoginPage — interactions with the Dify sign-in screen.
 */
export class LoginPage extends BasePage {
  // Locators
  readonly emailInput = this.page.getByLabel('Email')
  readonly passwordInput = this.page.getByLabel('Password')
  readonly signInButton = this.page.getByRole('button', { name: /sign in/i })
  readonly errorMessage = this.page.getByRole('alert')

  constructor(page: Page) {
    super(page)
  }

  /** Navigate to the sign-in page. */
  async navigate(): Promise<void> {
    await this.goto('/signin')
    await expect(this.signInButton).toBeVisible()
  }

  /**
   * Sign in using the provided credentials.
   * Waits for the browser to leave the sign-in page before resolving.
   */
  async signIn(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.signInButton.click()
  }

  /** Sign in as the admin user configured in env vars. */
  async signInAsAdmin(): Promise<void> {
    await this.signIn(env.adminEmail, env.adminPassword)
  }

  /** Assert that an error message is visible after a failed sign-in. */
  async expectError(messagePattern?: string | RegExp): Promise<void> {
    if (messagePattern) {
      await expect(this.page.getByText(messagePattern)).toBeVisible()
    }
    else {
      await expect(this.errorMessage).toBeVisible()
    }
  }
}
