---
name: check-secrets
description: Use before a commit or push, or when asked to check for secrets, passwords, tokens or leaked credentials in files that would go to GitHub. Scans changed and new files, checks .env is ignored, and checks test artifacts (traces) cannot leak credentials.
---

# Check for secrets before GitHub

The repo is PUBLIC. Anything committed, and any CI artifact, can be read by anyone.
Never print a secret value in the output. Report only the file, line and variable name.
Do not commit, push or stage anything — the user does that herself.

## 1. Files that would go to GitHub

```bash
{ git diff --cached --name-only; git diff --name-only; git ls-files --others --exclude-standard; } | sort -u
```

Skip deleted files (`[ -f "$f" ]`). These are the files to scan.

## 2. `.env` and local files stay local

- `git check-ignore -q .env` must succeed.
- `.env`, `CLAUDE.local.md`, `.claude/settings.local.json`, `playwright/.auth/`,
  `test-results/`, `playwright-report/` must NOT appear in the list from step 1.
- `.env.example` is fine to commit, but every value in it must be empty.

## 3. Real values from `.env` must not appear in code

For every non-empty value in `.env`, search the files from step 1 with a fixed-string match
and print only the file names, never the value:

```bash
while IFS='=' read -r key value; do
  case "$key" in ''|\#*) continue ;; esac
  [ -z "$value" ] && continue
  for f in $FILES; do [ -f "$f" ] && grep -qF -- "$value" "$f" && echo "$key found in $f"; done
done < .env
```

## 4. Common secret patterns

Search the files from step 1 (case-insensitive) and look at every hit:

- `password\s*[:=]\s*['"][^'"]+`, `passwd`, `secret\s*[:=]`, `api[_-]?key`, `token\s*[:=]`
- `Bearer [A-Za-z0-9._-]{20,}`, `ghp_`, `github_pat_`, `sk-`, `AKIA[0-9A-Z]{16}`, `-----BEGIN .*PRIVATE KEY-----`
- Real e-mail addresses hard-coded in tests (test data should come from `utils/Credentials.ts`).

Known safe hits, not findings: the deliberately wrong password `'wrong-password-123'` and
`nobody@example.com` in the login tests, throwaway `@example.com` users generated in
`utils/TestData.ts`, and `${{ secrets.* }}` references in `.github/workflows/`.

## 5. Artifacts cannot leak credentials

A Playwright trace stores every typed value in plain text, and CI uploads `playwright-report/`
(with traces) as an artifact. Every spec file that fills in a password or reads `Credentials`
must contain `test.use({ trace: 'off' })`. Check with:

```bash
grep -l "Credentials" tests -r | xargs grep -L "trace: 'off'"
```

Any file printed is a finding.

The page snapshot attached to a failed test (`error-context.md`, also embedded in the HTML report)
stores form field values. Check that every Page Object method that types a secret clears the field
afterwards (like `LoginPage.login()`), and that `.github/workflows/playwright.yml` still has the
"Keep credentials out of the public report" step before `upload-artifact`.

## Report

- **OK** — list what was checked, one line each.
- **Finding** — file:line, what kind of secret (variable name or pattern), why it is a problem,
  and the proposed fix (move to `.env` + `utils/Credentials.ts`, add to `.gitignore`, `test.use({ trace: 'off' })`).
- If a secret was already pushed in an earlier commit, say that removing it from the code is not
  enough: the password must be changed, because git history keeps the old value.
