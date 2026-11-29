---
name: run-and-heal
description: Use when asked to run the Playwright tests, check why a test fails, or fix ("heal") failing or flaky tests. Runs the suite, finds the root cause of each failure against the live site, fixes the test (not the assertion's intent) and re-runs until green.
---

# Run and heal Playwright tests

The tests run against the live demo site https://practicesoftwaretesting.com, so failures can come
from the test code OR from the site changing. Find out which before changing anything.
Do not commit or push — the user does that herself.

## 1. Run

```bash
npx tsc --noEmit -p .
npx playwright test --reporter=line            # or a single file / --project=chromium while iterating
```

If everything passes, report the totals (passed / skipped / failed per browser) and stop.

## 2. Diagnose each failure

- Read `test-results/<test-name>-<browser>/error-context.md` — it has the error, the call log and
  a page snapshot from the moment of failure.
- Decide which kind it is:
  - **Locator changed** — element not found / not visible. Check the live DOM for the right `data-test`.
  - **Text or data changed** — e.g. product count, extra badge in a heading ("Ear Protection ECO").
  - **Timing** — passes alone, fails in parallel or in one browser only.
  - **Site bug or site down** — the page itself is broken for a real user.
- To look at the live page, write a throwaway spec `tests/zz-explore.spec.ts` that prints what you
  need (`data-test` values, texts, URL), run it with `--project=chromium`, and DELETE it afterwards.

## 3. Heal

Rules:
- Fix the Page Object in `pages/` when a locator changed, not every test separately.
  For API tests, fix the API object in `api/` when an endpoint or parameter changed.
- Prefer `getByTestId()` (`data-test`), then `getByRole()`. CSS classes only when there is no `data-test`.
- Timeouts only from `utils/Timeouts.ts`. Never add `waitForTimeout()`.
- For lists that reload, use `expect(...).toPass()` instead of reading texts once.
- Do NOT weaken a test to make it green: don't delete assertions, don't change `toHaveText` to a
  check that cannot fail, don't raise timeouts blindly. Loosen only what the site legitimately
  changed (e.g. `toContainText` for a heading that now has a badge) and say why.
- **Site bug** → do not change the test. Report it to the user with the evidence.

## 4. Verify

1. Re-run the healed test in all three browsers: `npx playwright test <file> -g "<test name>"`.
2. Run it 3 times to catch flakiness: add `--repeat-each=3`.
3. Run the full suite once more.

Stop after 3 heal attempts on the same test and ask the user.

## Report

For every change: **what** was changed, **where** (file:line), **why** (root cause from step 2).
Then the final totals of the full run.
