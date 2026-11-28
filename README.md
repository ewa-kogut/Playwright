# Practice Software Testing – Playwright E2E tests

[![Playwright Tests](https://github.com/ewa-kogut/practice-software-testing-playwright/actions/workflows/playwright.yml/badge.svg)](https://github.com/ewa-kogut/practice-software-testing-playwright/actions/workflows/playwright.yml)

End-to-end UI tests for [practicesoftwaretesting.com](https://practicesoftwaretesting.com) — a demo
online tool shop built for testers. Written in **Playwright + TypeScript** using the **Page Object Model**,
run on every pull request in **Chromium, Firefox and WebKit**.

## Tech stack

| | |
|---|---|
| Test framework | [Playwright Test](https://playwright.dev) |
| Language | TypeScript (strict mode) |
| Design pattern | Page Object Model |
| CI | GitHub Actions — runs all tests in 3 browsers, uploads an HTML report |
| Code review | Claude reviews every pull request and leaves inline comments |
| Secrets | `.env` locally, GitHub Actions secrets on CI |

## What is tested

26 test cases × 3 browsers = **78 test runs** (76 run, 2 skipped: the login with the real account
runs in Chromium only, so that wrong credentials cannot produce a burst of failed logins).

| Area | File | Scenarios |
|---|---|---|
| Home page | `tests/home.spec.ts` | product list, search, no-results message, clearing search, sorting by price (asc / desc), opening product details |
| Hand Tools | `tests/categories/hand-tools.spec.ts` | navigation from menu, product list, sub-category filter, product details |
| Power Tools | `tests/categories/power-tools.spec.ts` | navigation from menu, product list, sub-category filter, product details |
| Other | `tests/categories/other.spec.ts` | navigation from menu, product list, sub-category filter, product details |
| Special Tools | `tests/categories/special-tools.spec.ts` | navigation from menu, empty category message |
| Rentals | `tests/categories/rentals.spec.ts` | navigation from menu, rental list, rental details |
| Login | `tests/login.spec.ts` | successful login (Chromium only; skipped if Cloudflare shows a bot check), wrong password error (non-existent account) |

## Project structure

```
├── .claude/skills/                    # Claude Code skills (see "AI-assisted workflow")
├── .github/workflows/
│   ├── playwright.yml                 # CI: all tests in 3 browsers, required for merging
│   └── code-review.yml                # AI code review on every pull request
├── pages/                             # Page Objects
│   ├── HomePage.ts
│   ├── CategoryPage.ts                # one class for all four product categories
│   ├── RentalsPage.ts
│   ├── LoginPage.ts
│   └── ProductPage.ts
├── tests/                             # test specs
│   ├── categories/
│   ├── home.spec.ts
│   └── login.spec.ts
├── utils/
│   ├── Timeouts.ts                    # all wait times in one place
│   ├── Credentials.ts                 # reads login data from environment variables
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

# login tests need credentials of an account registered on practicesoftwaretesting.com
cp .env.example .env    # then fill in TEST_USER_EMAIL and TEST_USER_PASSWORD

npm test                               # all tests, all browsers
npm run test:chromium                  # Chromium only
npx playwright test tests/categories   # one folder
npm run report                         # open the HTML report
npm run typecheck                      # TypeScript type-check
```

Without a `.env` file the login tests are **skipped**, not failed, so the rest of the suite still runs.

### Test account

- Register your own account on [practicesoftwaretesting.com](https://practicesoftwaretesting.com/auth/register)
  and use only that one. Don't reuse the password of your real e-mail account.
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
- **The demo database is reset from time to time**, which deletes registered accounts. If
  `user can log in with valid credentials` suddenly fails with "Invalid email or password",
  register the account again with the same e-mail and password. Nothing else needs to change.
- **The site is behind Cloudflare.** On CI (GitHub's data-centre IPs) Cloudflare sometimes shows a
  "Performing security verification" page instead of the real one. The real-account login test
  recognises that page (`utils/BotCheck.ts`) and is reported as **skipped** with the reason, rather
  than failing the build. Tests never try to get around the bot check. Self-hosting the shop in CI
  would remove this limitation (see Roadmap).
- **The site can be slow under load**, so the number of parallel workers is kept low
  (1 on CI, 3 locally). More workers caused `page.goto` timeouts, mostly in WebKit.

## Design decisions

- **`data-test` locators.** The site marks elements with `data-test="..."`, so `testIdAttribute` is set
  to `data-test` and tests use `getByTestId()`. These attributes don't change with styling, unlike CSS classes.
  The one exception is rental names, which have no `data-test`; there a CSS class is used, with a comment.
- **Page Objects hold locators and actions, tests hold assertions.** Pages that share a layout share
  a class — `CategoryPage` takes the category slug as a parameter instead of four copy-pasted classes.
- **No fixed sleeps.** Every wait is an auto-retrying `expect(...)`. Lists that reload after sorting
  or filtering are checked with `expect(...).toPass()`, because reading texts once does not wait for the reload.
  All timeouts live in `utils/Timeouts.ts`.
- **Secrets never reach the repository.** Credentials come from `.env` (git-ignored) locally and from
  GitHub Actions secrets on CI.
- **Secrets never reach CI artifacts either.** A Playwright trace stores every typed value in plain
  text, and CI uploads traces with the HTML report. Login tests therefore run with
  `test.use({ trace: 'off' })`.
- **Tests never put the real account at risk.** The wrong-password test uses a non-existent
  account, the real-account login runs in one browser with no retries, and tests run with a low
  number of workers (1 on CI, 3 locally) because the target is a shared public demo site.
- **Protected `main` branch.** Changes go through pull requests, and merging is blocked until the
  full test suite passes in all three browsers.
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
- [ ] API tests for the shop's REST API, including hybrid API + UI scenarios
- [ ] Register the test account automatically before the tests, so a database reset needs no manual step
- [ ] Full checkout flow (product → cart → checkout)
- [ ] Custom fixtures instead of `beforeEach`
- [ ] Log in once with `storageState` and reuse the session
- [ ] Test tags (`@smoke`, `@search`, …) with matching npm scripts (e.g. `npm run test:smoke`)
- [ ] ESLint with `eslint-plugin-playwright` in CI
- [ ] HTML report published to GitHub Pages
