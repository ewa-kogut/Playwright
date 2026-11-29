---
name: pre-commit
description: Use when the user is about to commit or push, or asks whether the changes are ready to commit. Runs type-check, the full test suite, the secrets check and a README check, then proposes a commit message. Never commits.
---

# Pre-commit check

Do not run `git add`, `git commit` or `git push` — the user does that herself.

1. **Branch** — `git branch --show-current`. If it is `main`, warn: `main` is protected and only
   accepts pull requests with a green `test` job, so the work should be on a feature branch.
2. **Types** — `npx tsc --noEmit -p .`
3. **Tests** — `npx playwright test --reporter=line` (all three browsers, same as CI).
   If anything fails, follow the `run-and-heal` skill before continuing.
4. **Secrets** — follow the `check-secrets` skill.
5. **Leftovers** — no `test.only`, no `zz-explore` files, no `console.log` debug output, no
   `waitForTimeout()` in `tests/`, `pages/` or `api/`.
6. **README is up to date** — first run `npm run check:readme` (the same check CI runs; it covers
   the counts, tables, structure, scripts and skills below) and fix everything it reports. Then
   check by reading what the script cannot: that the scenario descriptions in the tables still
   match the tests, and the points below. Compare with the code, not with memory:
   - test count: `npx playwright test --list --project=chromium` gives the UI test cases,
     `--project=api` the API tests, and `--list` alone the total runs; "N UI test cases × 3 browsers
     + K API tests = M test runs" must match, and both tables must list every spec file with its scenarios;
   - "Project structure" lists every file in `api/`, `pages/`, `utils/`, `.github/workflows/` and the
     top-level config files (`CLAUDE.md`, `.env.example`, `playwright.config.ts`);
   - "Running the tests" matches the `scripts` in `package.json`;
   - "AI-assisted workflow" lists every skill in `.claude/skills/`;
   - "Roadmap": items done in this change are ticked `[x]`.
   Fix what is out of date (README edits are fine to make), and list the fixes in the report.

## Report

A short checklist with ✅ / ❌ for each step, totals from the test run, and any findings with
file:line. If everything is green, list the files that will be committed and propose a commit
message (imperative, one summary line, then a few bullet points).
