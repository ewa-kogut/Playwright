import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { UsersApi } from '../api/UsersApi';
import { BotCheck } from '../utils/BotCheck';
import { Credentials } from '../utils/Credentials';
import { TestData } from '../utils/TestData';
import { Timeouts } from '../utils/Timeouts';

let loginPage: LoginPage;

// Without credentials these tests are skipped, not failed.
// Locally: copy .env.example to .env and fill it in.
// On CI: values come from GitHub secrets TEST_USER_EMAIL / TEST_USER_PASSWORD.
test.skip(!Credentials.isSet(), 'TEST_USER_EMAIL / TEST_USER_PASSWORD are not set');

// A trace records every typed value, including the password, and on CI it is
// uploaded as a public artifact. So this file never records a trace.
test.use({ trace: 'off' });

// No retries: if the credentials stop working, retrying only adds failed logins
// on the real account, which the site may treat as an attack and lock the account.
test.describe.configure({ retries: 0 });

test.beforeEach(async ({ page }) => {
  loginPage = new LoginPage(page);
  await loginPage.goto();
});

test('user can log in with valid credentials', async ({ page, request, browserName }) => {
  // The only test that uses the real account. It runs in one browser, so a run with
  // wrong credentials makes 1 failed login instead of 3. The login form itself is
  // still covered in all browsers by the wrong-password test below.
  test.skip(browserName !== 'chromium', 'real account is used in Chromium only');

  // Re-create the account if a database reset on the demo site deleted it.
  const account = await new UsersApi(request).ensureExists(Credentials.EMAIL, Credentials.PASSWORD);
  test.info().annotations.push({ type: 'test account', description: account });

  await loginPage.login(Credentials.EMAIL, Credentials.PASSWORD);

  await expect(page).toHaveURL(/\/account/, { timeout: Timeouts.NAVIGATION });

  // Wait for whichever comes first: the account page or Cloudflare's bot check.
  // The bot check is the site protecting itself, not a bug, so the test is skipped
  // and the reason shows up in the report instead of a red build.
  const accountTitle = loginPage.pageTitle.filter({ hasText: 'My account' });
  const botCheck = BotCheck.heading(page);
  await expect(accountTitle.or(botCheck)).toBeVisible({ timeout: Timeouts.NAVIGATION });
  test.skip(await botCheck.isVisible(), BotCheck.REASON);

  await expect(loginPage.pageTitle).toHaveText('My account');
  await expect(loginPage.userMenu).toBeVisible();
});

test('login with a wrong password shows an error', async ({ page }) => {
  // An account that does not exist, never the real one: repeated failed logins
  // on the real account can lock it.
  await loginPage.login(TestData.NonExistentAccount.EMAIL, TestData.NonExistentAccount.PASSWORD);

  await expect(loginPage.errorMessage).toHaveText(TestData.Messages.INVALID_LOGIN, { timeout: Timeouts.NAVIGATION });
  await expect(page).toHaveURL(/\/auth\/login/);
});
