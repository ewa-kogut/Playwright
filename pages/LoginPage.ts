import { type Locator, type Page } from '@playwright/test';
import { Timeouts } from '../utils/Timeouts';

export class LoginPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly pageTitle: Locator;
  // After login the "Sign in" link is replaced by a menu with the user's name.
  readonly userMenu: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByTestId('email');
    this.passwordInput = page.getByTestId('password');
    this.submitButton = page.getByTestId('login-submit');
    this.errorMessage = page.getByTestId('login-error');
    this.pageTitle = page.getByTestId('page-title');
    this.userMenu = page.getByTestId('nav-menu');
  }

  async goto() {
    await this.page.goto('/auth/login');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
    // If the login fails, the form stays on screen with the password still in the field,
    // and the page snapshot Playwright attaches to a failed test would store it in plain
    // text in the report. The request has already been sent, so the field can be emptied.
    //
    // The only error ignored here is the field not being there any more: after a successful
    // login the app navigates away, so the field is gone (timeout) or disappears mid-action.
    // In both cases there is nothing left to clear and nothing that could leak.
    await this.passwordInput.fill('', { timeout: Timeouts.FIELD_CLEAR }).catch(() => {});
  }
}
