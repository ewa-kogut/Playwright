import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { API_URL } from './ApiUrl';

export type NewUser = { first_name: string; last_name: string; email: string; password: string };
export type AccountStatus = 'created' | 'exists' | 'unknown';

export class UsersApi {
  constructor(private readonly request: APIRequestContext) {}

  async register(user: NewUser): Promise<APIResponse> {
    return this.request.post(`${API_URL}/users/register`, {
      data: user,
      headers: { Accept: 'application/json' },
    });
  }

  async login(email: string, password: string): Promise<APIResponse> {
    return this.request.post(`${API_URL}/users/login`, {
      data: { email, password },
      headers: { Accept: 'application/json' },
    });
  }

  async me(token: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/users/me`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    });
  }

  // The demo shop resets its database from time to time, which deletes the test account.
  // Called before the UI login test to bring it back.
  //
  // It registers first and never logs in: a registration attempt for an existing e-mail
  // just returns 409, while a failed login would count towards locking the account.
  async ensureExists(email: string, password: string): Promise<AccountStatus> {
    const response = await this.register({ first_name: 'Automation', last_name: 'Tester', email, password });

    if (response.status() === 201) return 'created';
    if (response.status() === 409) return 'exists';

    if (response.status() === 422) {
      // Validation error, e.g. a password that breaks the site's rules. Only the field
      // names are reported, never the values, because the report is public.
      const fields = Object.keys(await response.json().catch(() => ({}))).join(', ');
      throw new Error(`Registering the test account was rejected (422) for: ${fields || 'unknown fields'}`);
    }

    // Anything else (for example a Cloudflare block on CI) is not worth failing for here:
    // the login test that follows will show what is going on.
    return 'unknown';
  }
}
