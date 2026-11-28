import { type Locator, type Page } from '@playwright/test';

// The demo site is behind Cloudflare. It sometimes shows a "verify you are not a bot"
// page instead of the real one, mostly to CI runners, whose data-centre IPs look like bots.
// Tests use this to recognise that page; they never try to get around it.
export class BotCheck {
  static readonly REASON =
    'Cloudflare showed a bot check instead of the page (common on CI runners) - not a test failure';

  static heading(page: Page): Locator {
    return page.getByRole('heading', { name: 'Performing security verification' });
  }
}
