// Login data comes from environment variables, never from the code.
// Locally they are read from .env (see playwright.config.ts),
// on CI they come from GitHub Actions secrets.
export class Credentials {
  static readonly EMAIL = process.env.TEST_USER_EMAIL ?? '';
  static readonly PASSWORD = process.env.TEST_USER_PASSWORD ?? '';

  static isSet(): boolean {
    return Credentials.EMAIL !== '' && Credentials.PASSWORD !== '';
  }
}
