import { type NewUser } from '../api/UsersApi';

// A brand-new throwaway user for API tests: unique e-mail on example.com (a domain reserved
// for examples, so no real mailbox gets anything) and a random password that meets the
// shop's rules (upper- and lowercase letter, number, symbol, 8+ characters).
// API tests never use the real test account from Credentials.
export function newTestUser(): NewUser {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    first_name: 'Api',
    last_name: 'Tester',
    email: `api-test-${id}@example.com`,
    password: `Aa1!${Math.random().toString(36).slice(2, 12)}`,
  };
}
