---
name: new-page-object
description: Use when adding tests for a new page or feature of practicesoftwaretesting.com, or creating a new Page Object. Follows the project's Page Object Model conventions.
---

# New Page Object and tests

## 1. Look at the live page first

Write a throwaway `tests/zz-explore.spec.ts` that opens the page and prints all `data-test`
values and the texts you need, run it with `--project=chromium`, then DELETE it.
(`npx playwright codegen https://practicesoftwaretesting.com` works too, but needs a human.)

## 2. Page Object — `pages/<Name>Page.ts`

- Class `<Name>Page`, fields `readonly page: Page` and one `readonly` `Locator` per element.
- Create every locator in the constructor (locators are lazy, so this is safe).
- Locators: `page.getByTestId('...')` first (`testIdAttribute` is `data-test`), then `getByRole`.
- Methods for actions (`goto()`, `search()`, `login()`), never assertions — those belong in tests.
- If pages share a layout, use one class with a parameter (see `pages/CategoryPage.ts`).

## 3. Tests — `tests/<area>.spec.ts` (or a subfolder, e.g. `tests/categories/`)

- `let xPage: XPage;` + `test.beforeEach` that creates it (and opens the page if every test needs it).
- Only request `{ page }` in a test that uses `page` directly.
- Every timeout from `utils/Timeouts.ts`; no `waitForTimeout()`.
- Product names, search terms, expected messages and other fixed data from `TestData` in
  `utils/TestData.ts` — add new values there instead of typing them in the spec.
- Credentials only from `utils/Credentials.ts`, and such a file must have `test.use({ trace: 'off' })`.
- Layout: arrange / act / assert separated by blank lines; comment only the non-obvious *why*.
- Avoid exact counts or texts that the demo site may change, unless the test is about them —
  then add a comment saying so.

## API objects and API tests

For a new API resource, the same split applies: an API object in `api/<Name>Api.ts` (constructor
takes `APIRequestContext`, URLs from `api/ApiUrl.ts`, methods return the raw `APIResponse`) and
tests in `tests/api/<name>.api.spec.ts`, which run in the `api` project. API tests never use
`Credentials`; they create users with `newTestUser()` from `utils/TestData.ts`. Check the endpoint
in the API docs first: https://api.practicesoftwaretesting.com/api/documentation

## 4. Check

`npx tsc --noEmit -p .`, then run the new file in all three browsers. Report what / where / why.
Do not commit or push.
