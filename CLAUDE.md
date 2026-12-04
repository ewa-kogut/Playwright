# CLAUDE.md

Playwright + TypeScript UI and API tests for the live demo shop https://practicesoftwaretesting.com,
built with the Page Object Model and matching API objects. The repository is **public** — treat
everything committed and every CI artifact as readable by anyone.

## Commands

```bash
npm run typecheck                                   # tsc --noEmit
npm test                                            # UI tests in Chromium + Firefox + WebKit, and API tests
npm run test:chromium                               # UI tests in one browser, for fast iteration
npm run test:api                                    # API tests only (no browser)
npm run check:readme                                # README vs code; also runs on CI and blocks merging
npx playwright test tests/login.spec.ts -g "wrong"  # one file / one test
npm run report                                      # open the HTML report
```

Login tests need `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` in `.env` (copy `.env.example`);
without them they are skipped. On CI they come from GitHub Actions secrets.

## Structure

- `pages/` — Page Objects. `CategoryPage` is shared by all four product categories (slug parameter).
- `tests/` — specs; `tests/categories/` for category and rentals pages.
- `utils/Timeouts.ts` — every wait time. `utils/Credentials.ts` — login data from env variables.
- `utils/TestData.ts` — the `TestData` class with fixed test data (product names, search terms,
  expected messages, billing address), plus `newTestUser()` / `newGuest()` for unique users.
  `utils/Price.ts` — formats amounts the way the shop shows them.
- `api/` — API objects (one class per resource: products, categories, carts, users), the API counterpart
  of `pages/`. `tests/api/` — API tests, run once in the `api` project without a browser.
- `UsersApi.ensureExists()` registers the test account if a database reset deleted it. It registers
  first (409 = already exists) and never logs in, so it adds no failed logins.
- `.claude/skills/` — project skills: `pre-commit`, `check-secrets`, `run-and-heal`, `new-page-object`.

## Conventions

**Locators**
- `getByTestId()` first (`testIdAttribute` is `data-test`), then `getByRole()`.
  CSS classes only when an element has no `data-test`, with a comment saying so.
- Locators are `readonly` fields created in the Page Object constructor. Reuse them in methods
  instead of building the same locator again.

**Page Objects vs tests**
- Page Objects contain locators and actions only. Assertions belong in tests.
- Pages with the same layout share one class with a parameter, not copy-pasted classes.

**API objects vs API tests**
- API objects in `api/` send requests and return the raw `APIResponse`; tests check status and body.
- Assert the status code before reading the body, also for requests that only prepare data.
  Otherwise a server error shows up as a confusing `TypeError` instead of "expected 200, got 500".
- URLs come from `api/ApiUrl.ts`. API tests never use `Credentials` — they create throwaway users
  with `newTestUser()` from `utils/TestData.ts`.
- Avoid exact counts from the live demo data; check consistency instead (e.g. `last_page` vs `total`).

**Waiting**
- Only auto-retrying `expect(...)`. Never `waitForTimeout()` or fixed sleeps.
- Lists that reload (search, sort, filter): `expect(async () => { ... }).toPass()`.
- Every timeout comes from `utils/Timeouts.ts`, no magic numbers.
- Product names, search terms and expected texts come from `TestData`, not string literals in specs.
- Checkout tests continue as a guest (`newGuest()`), never with the real account.
- Tests that put a product in the cart pick one in stock with `findProductInStock()`, never a
  hard-coded product: stock on the shared demo site changes.

**Tests**
- `let xPage` + `test.beforeEach` for shared setup. Request `{ page }` only in tests that use it.
- Arrange / act / assert separated by blank lines. Comments explain *why*, not *what*.
- Don't weaken an assertion to make a test pass. If the live site legitimately changed, loosen only
  that part and explain it in a comment (e.g. `toContainText` for a heading with an "ECO" badge).
- Hard-coded counts or texts from the demo site get a comment when the test depends on them.
- The site is behind Cloudflare and CI runners sometimes get its bot check page. Recognise it with
  `utils/BotCheck.ts` and `test.skip(..., BotCheck.REASON)`; never try to get around it
  (no stealth plugins, faked user agents or similar).
- New Page Objects and tests are code-reviewed against the `new-page-object` skill.

## Security — must never be broken

- No credentials, tokens or real e-mail addresses in code, comments, README or `.env.example`
  (its values stay empty). Login data only through `utils/Credentials.ts`.
- `.env`, `CLAUDE.local.md`, `.claude/settings.local.json`, `playwright/.auth/`, `test-results/`
  and `playwright-report/` are git-ignored and must stay that way.
- A Playwright trace stores typed values in plain text and CI uploads traces as an artifact.
  **Every spec that uses `Credentials` must have `test.use({ trace: 'off' })`.**
- The page snapshot attached to a failed test (`error-context`) stores form field values too.
  Any action that types a secret must clear the field afterwards (see `LoginPage.login()`), and
  the CI step "Keep credentials out of the public report" must stay before the artifact upload.
- Workflow secrets are referenced only as `${{ secrets.NAME }}`, never echoed in a `run:` step.
- The real account (`Credentials`) is used only for logins that are expected to succeed, in one
  browser, with `retries: 0`. Negative login tests (wrong password, locked account, validation)
  use a non-existent address such as `nobody@example.com`. Repeated failed logins can lock the account.

## Code review checklist

When reviewing a pull request, check in this order:

1. **Security** — anything from the section above. A leaked secret is always a blocking finding.
2. **Correctness** — missing `await`, assertions that can never fail, tests that depend on each
   other or on run order, `test.only` left in.
3. **Flakiness** — fixed sleeps, reading texts once from a list that reloads, locators that match
   more than one element, exact-text checks on content that can change.
4. **Conventions** — the rules above, especially duplicated locators, timeouts outside `Timeouts.ts`
   and test data typed into specs instead of `TestData`.
5. **Docs** — if tests were added or removed, the test count and table in `README.md` must match.

Keep comments specific: file and line, what is wrong, and a suggested fix. Skip pure style nitpicks.

## CI and branches

- `main` is protected: changes go through pull requests, and the `test` job (full suite: UI tests
  in all three browsers plus API tests) must pass before merging. Work on feature branches.
