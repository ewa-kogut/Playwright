import { test, expect } from '@playwright/test';
import { API_URL } from '../../api/ApiUrl';
import { UsersApi } from '../../api/UsersApi';
import { TestData, newTestUser } from '../../utils/TestData';

// These tests create their own throwaway user on example.com and never touch the real
// test account, so failed logins here cannot lock anything that matters.
let usersApi: UsersApi;

test.beforeEach(async ({ request }) => {
  usersApi = new UsersApi(request);
});

test('registration returns the new user without the password', async () => {
  const user = newTestUser();

  const response = await usersApi.register(user);

  expect(response.status()).toBe(201);
  const created = await response.json();
  expect(created.email).toBe(user.email);
  expect(created).not.toHaveProperty('password');
});

test('a registered user can log in and gets a token', async () => {
  const user = newTestUser();
  expect((await usersApi.register(user)).status()).toBe(201);

  const response = await usersApi.login(user.email, user.password);

  expect(response.status()).toBe(200);
  expect((await response.json()).access_token).toEqual(expect.any(String));
});

test('a logged-in user can read their own profile', async () => {
  const user = newTestUser();
  expect((await usersApi.register(user)).status()).toBe(201);
  const login = await usersApi.login(user.email, user.password);
  expect(login.status()).toBe(200);
  const { access_token } = await login.json();

  const response = await usersApi.me(access_token);

  expect(response.status()).toBe(200);
  expect((await response.json()).email).toBe(user.email);
});

test('registering the same e-mail twice returns 409', async () => {
  const user = newTestUser();
  expect((await usersApi.register(user)).status()).toBe(201);

  const duplicate = await usersApi.register(user);

  expect(duplicate.status()).toBe(409);
  // Exact error text from the live API; update it if the site rewords the message.
  expect(await duplicate.json()).toEqual({ email: [TestData.Messages.DUPLICATE_EMAIL] });
});

test('login with a non-existent account returns 401', async () => {
  const response = await usersApi.login(TestData.NonExistentAccount.EMAIL, TestData.NonExistentAccount.PASSWORD);

  expect(response.status()).toBe(401);
});

test('profile cannot be read without a token', async ({ request }) => {
  const response = await request.get(`${API_URL}/users/me`, {
    headers: { Accept: 'application/json' },
  });

  expect(response.status()).toBe(401);
});
