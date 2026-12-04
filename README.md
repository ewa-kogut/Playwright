# Practice Software Testing – Playwright E2E tests

[![Playwright Tests](https://github.com/ewa-kogut/practice-software-testing-playwright/actions/workflows/playwright.yml/badge.svg)](https://github.com/ewa-kogut/practice-software-testing-playwright/actions/workflows/playwright.yml)

End-to-end UI and API tests for [practicesoftwaretesting.com](https://practicesoftwaretesting.com) — a demo
online tool shop built for testers. Written in **Playwright + TypeScript** using the **Page Object Model**
(and matching API objects), run on every pull request — UI tests in **Chromium, Firefox and WebKit**,
API tests against the shop's REST API.

## Tech stack

| | |
|---|---|
| Test framework | [Playwright Test](https://playwright.dev) |
| Language | TypeScript (strict mode) |
| Design pattern | Page Object Model for the UI, API objects for the REST API |
| API testing | Playwright `request` fixture, no browser |
| CI | GitHub Actions — runs UI tests in 3 browsers and API tests, uploads an HTML report with a screenshot of every failure |
| Code review | Claude reviews every pull request and leaves inline comments |
| Secrets | `.env` locally, GitHub Actions secrets on CI |

## What is tested

33 UI test cases × 3 browsers + 34 API tests = **133 test runs** (131 run, 2 skipped: the login with
the real account runs in Chromium only, so that wrong credentials cannot produce a burst of failed logins).

**UI tests**

| Area | File | Scenarios |
|---|---|---|
| Home page | `tests/home.spec.ts` | product list, search, no-results message, clearing search, sorting by price (asc / desc), opening product details |
| Hand Tools | `tests/categories/hand-tools.spec.ts` | navigation from menu, product list, sub-category filter, product details |
| Power Tools | `tests/categories/power-tools.spec.ts` | navigation from menu, product list, sub-category filter, product details |
| Other | `tests/categories/other.spec.ts` | navigation from menu, product list, sub-category filter, product details |
| Special Tools | `tests/categories/special-tools.spec.ts` | navigation from menu, empty category message |
| Rentals | `tests/categories/rentals.spec.ts` | navigation from menu, rental list, rental details |
| Cart | `tests/cart.spec.ts` | add to cart (toast and cart icon), quantity / price / total in the cart, changing the quantity, removing a product |
| Checkout | `tests/checkout.spec.ts` | full guest order paid on delivery (cart → guest → address → payment → invoice), payment locked until the address is complete, postcode lookup |
| Login | `tests/login.spec.ts` | successful login (Chromium only; skipped if Cloudflare shows a bot check), wrong password error (non-existent account) |

**API tests** — run once, without a browser (`npm run test:api`)

| Area | File | Scenarios |
|---|---|---|
| Products | `tests/api/products.api.spec.ts` | pagination (pages don't overlap, page after the last is empty), response fields, product details, 404 for unknown id, search (match / no match), sorting by price (asc / desc), filters by rental / category / brand / price range, unknown category (empty list), related products |
| Carts | `tests/api/carts.api.spec.ts` | new cart is empty, adding a product, adding the same product again sums the quantity, changing the quantity, removing a product, deleting the cart; unknown product (422), quantity 0 when adding or changing (422), unknown cart (404) |
| Categories | `tests/api/categories.api.spec.ts` | category tree contains the menu categories |
| Users | `tests/api/users.api.spec.ts` | registration (no password in the response), login returns a token, reading own profile, duplicate e-mail (409), unknown account (401), profile without token (401) |

API user tests create their own throwaway users on `example.com` and never use the real test account.
Cart tests create their own anonymous carts, delete them afterwards and pick a product in stock through the API.

## Project structure

```
├── .claude/skills/                    # Claude Code skills (see "AI-assisted workflow")
├── .github/workflows/
│   ├── playwright.yml                 # CI: UI tests in 3 browsers + API tests, required for merging
│   └── code-review.yml                # AI code review on every pull request
├── api/                               # API objects (the API counterpart of pages/)
│   ├── ApiUrl.ts
│   ├── ProductsApi.ts                 # list with sort, pagination and filters
│   ├── CartsApi.ts                    # anonymous carts, as in the guest checkout
│   ├── CategoriesApi.ts
│   └── UsersApi.ts                    # also re-creates the test account if a reset deleted it
├── pages/                             # Page Objects
│   ├── HomePage.ts
│   ├── CategoryPage.ts                # one class for all four product categories
│   ├── RentalsPage.ts
│   ├── LoginPage.ts
│   ├── ProductPage.ts
│   ├── CartPage.ts                    # checkout step 1 and the cart icon
│   └── CheckoutPage.ts                # checkout steps 2–4: guest, address, payment
├── scripts/
│   └── check-readme.mjs               # fails CI if this README no longer matches the code
├── tests/                             # test specs
│   ├── api/                           # API tests, separate Playwright project
│   ├── categories/
│   ├── home.spec.ts
│   ├── cart.spec.ts
│   ├── checkout.spec.ts
│   └── login.spec.ts
├── utils/
│   ├── Timeouts.ts                    # all wait times in one place
│   ├── Credentials.ts                 # reads login data from environment variables
│   ├── TestData.ts                    # fixed test data (TestData class), unique users and guests,
│   │                                  # and a product in stock picked through the API
│   ├── Price.ts                       # formats amounts like the shop, e.g. "$28.30"
│   └── BotCheck.ts                    # recognises Cloudflare's bot check page
├── .env.example                       # template for local credentials
├── CLAUDE.md                          # project rules for Claude and the code review checklist
└── playwright.config.ts
```

## Running the tests

Requirements: Node.js 20.12+ (uses the built-in `process.loadEnvFile()`, no `dotenv` needed).

```bash
npm ci
npx playwright install --with-deps

# the login test needs an e-mail and password (the account is created automatically, see below)
cp .env.example .env    # then fill in TEST_USER_EMAIL and TEST_USER_PASSWORD

npm test                               # all tests, all browsers
npm run test:chromium                  # UI tests in Chromium only
npm run test:api                       # API tests only
npx playwright test tests/categories   # one folder
npm run report                         # open the HTML report
npm run typecheck                      # TypeScript type-check
npm run check:readme                   # check that this README still matches the code
```

Without a `.env` file the login tests are **skipped**, not failed, so the rest of the suite still runs.

### Test account

- Put an e-mail and password of your choice in `.env`. There is no need to register by hand: before
  logging in, the test registers the account through the shop's API and, if it already exists
  (HTTP 409), simply logs in. Don't reuse the password of your real e-mail account.
- The password must follow the shop's rules: at least 8 characters with an uppercase letter,
  a lowercase letter, a number and a symbol.
- Only **one** test (`user can log in with valid credentials`) uses it, in Chromium only and with no
  retries. Every negative login test uses a non-existent address, so the suite never sends failed
  logins for your account.
- If the same account is used by another project, give each project its own account. With Gmail you
  can use plus addressing, e.g. `name+pst@gmail.com`: mail still goes to the same inbox, but the shop
  treats it as a separate account.
- To skip the real-account test while working on other tests:
  `npx playwright test --grep-invert "valid credentials"`.

## Known limitations

- **The target is a live, shared demo site.** Product lists, counts and texts can change without
  notice. Tests that depend on exact data have a comment saying so.
- **The demo database is reset from time to time**, which deletes registered accounts. The login
  test re-creates the account automatically (`UsersApi.ensureExists()` in `api/UsersApi.ts`).
  If it still fails with "Invalid email or password", the account exists with a different password
  than the one in `.env` / GitHub secrets.
- **The site is behind Cloudflare.** On CI (GitHub's data-centre IPs) Cloudflare sometimes shows a
  "Performing security verification" page instead of the real one. The real-account login test
  recognises that page (`utils/BotCheck.ts`) and is reported as **skipped** with the reason, rather
  than failing the build. Tests never try to get around the bot check. Self-hosting the shop in CI
  would remove this limitation (see Roadmap).
- **Checkout tests place real orders on the demo site** — one guest order per browser per run,
  paid "on delivery" with an `example.com` address. Stock changes as people buy, which is why the
  cart and checkout tests pick a product in stock through the API.
- **The site can be slow under load**, so the number of parallel workers is kept low
  (1 on CI, 3 locally). More workers caused `page.goto` timeouts, mostly in WebKit.

## Design decisions

- **`data-test` locators.** The site marks elements with `data-test="..."`, so `testIdAttribute` is set
  to `data-test` and tests use `getByTestId()`. These attributes don't change with styling, unlike CSS classes.
  The one exception is rental names, which have no `data-test`; there a CSS class is used, with a comment.
- **Page Objects hold locators and actions, tests hold assertions.** Pages that share a layout share
  a class — `CategoryPage` takes the category slug as a parameter instead of four copy-pasted classes.
- **API objects mirror Page Objects.** `api/` has one class per resource (products, categories,
  carts, users). They send requests and return the raw response, so tests assert on status codes and bodies.
  API tests run in their own Playwright project, once and without a browser, and create throwaway
  users instead of using the real test account.
- **No fixed sleeps.** Every wait is an auto-retrying `expect(...)`. Lists that reload after sorting
  or filtering are checked with `expect(...).toPass()`, because reading texts once does not wait for the reload.
  All timeouts live in `utils/Timeouts.ts`.
- **Test data in one place.** Product names, search terms, expected messages and the billing address
  are constants in the `TestData` class (`utils/TestData.ts`), so a change on the demo site is one
  edit. Users and guests get a unique `example.com` address on every run.
- **Checkout as a guest.** The order flow uses the shop's guest checkout, so it needs no account and
  never touches the real one. Prices are read from the product page and the cart's arithmetic is
  checked, instead of hard-coding prices that the demo data may change.
- **Products in stock are picked through the API.** Stock on the shared demo site changes (other
  people buy things), so cart and checkout tests ask the API for a product that is in stock
  (`findProductInStock()`) and open it in the browser, instead of a hard-coded product that may
  be sold out.
- **Secrets never reach the repository.** Credentials come from `.env` (git-ignored) locally and from
  GitHub Actions secrets on CI.
- **Secrets never reach CI artifacts either.** A Playwright trace stores every typed value in plain
  text, and CI uploads traces with the HTML report. Login tests therefore run with
  `test.use({ trace: 'off' })`. The page snapshot of a failed test stores form values as well, so
  `LoginPage.login()` empties the password field right after submitting, and a CI step checks the
  report for the password and does not upload it if it is found.
- **Tests never put the real account at risk.** The wrong-password test uses a non-existent
  account, the real-account login runs in one browser with no retries, and tests run with a low
  number of workers (1 on CI, 3 locally) because the target is a shared public demo site.
- **Protected `main` branch.** Changes go through pull requests, and merging is blocked until the
  full test suite passes (UI tests in all three browsers and the API tests).
- **The README is checked on CI.** `scripts/check-readme.mjs` compares the test counts, the test
  tables, the project structure, the npm scripts and the skill list with the code. A mismatch fails
  the required `test` job, so the documentation cannot silently go out of date.
- **AI code review on every pull request.** `.github/workflows/code-review.yml` runs Claude, which
  reviews the diff against the rules in `CLAUDE.md` and leaves inline comments with a severity.

## AI-assisted workflow

Project rules for AI tools live in [`CLAUDE.md`](CLAUDE.md) — the same file the pull request
reviewer uses as its checklist. The repository also includes [Claude Code](https://claude.com/claude-code)
skills in `.claude/skills/` that encode the project's conventions:

- `pre-commit` — type-check, full test run, secrets scan and README check before every commit
- `check-secrets` — makes sure no credentials end up in code or CI artifacts
- `run-and-heal` — diagnoses failing tests against the live site and fixes the root cause
  without weakening assertions
- `new-page-object` — scaffolds new Page Objects and tests following the conventions above

## Roadmap

- [ ] Run the shop locally in CI with Docker (it is open source), so tests don't depend on
      Cloudflare, database resets or the load on the public site
- [x] API tests for products, categories, carts and users, with API objects kept separate from UI code
- [ ] Hybrid API + UI scenarios (prepare data through the API, check it in the UI) — started:
      cart and checkout tests pick a product in stock through the API
- [x] Register the test account automatically before the tests, so a database reset needs no manual step
- [x] Full checkout flow (product → cart → checkout), as a guest
- [ ] Checkout with other payment methods and as a logged-in user
- [ ] Generated test data with `@faker-js/faker`
- [ ] Custom fixtures instead of `beforeEach`
- [ ] Log in once with `storageState` and reuse the session
- [ ] Test tags (`@smoke`, `@search`, …) with matching npm scripts (e.g. `npm run test:smoke`)
- [ ] ESLint with `eslint-plugin-playwright` in CI
- [ ] HTML report published to GitHub Pages
