// Checks that README.md still matches the code, so the docs cannot silently go out of date.
// Runs on CI before the tests (a mismatch makes the required `test` job fail) and locally with
// `npm run check:readme`. It only reads files and lists tests; it never runs them.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const readmePath = process.env.README_PATH ?? 'README.md';
const readme = readFileSync(readmePath, 'utf8');
const problems = [];

// --- 1. Test counts -------------------------------------------------------------------------
// "--list" only loads the test files, so no browser or network is needed.
function countTests(args) {
  const out = execSync(`npx playwright test --list ${args}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const match = out.match(/Total: (\d+) tests? in/);
  if (!match) throw new Error(`Could not read the test count from "playwright test --list ${args}"`);
  return Number(match[1]);
}

const ui = countTests('--project=chromium');
const api = countTests('--project=api');
const total = countTests('');

const countLine = readme.match(/(\d+) UI test cases × 3 browsers \+ (\d+) API tests = \*\*(\d+) test runs\*\*/);
if (!countLine) {
  problems.push('README: the line "N UI test cases × 3 browsers + K API tests = **M test runs**" is missing');
} else {
  const [, readmeUi, readmeApi, readmeTotal] = countLine.map(Number);
  if (readmeUi !== ui) problems.push(`README says ${readmeUi} UI test cases, the code has ${ui}`);
  if (readmeApi !== api) problems.push(`README says ${readmeApi} API tests, the code has ${api}`);
  if (readmeTotal !== total) problems.push(`README says ${readmeTotal} test runs, the code has ${total}`);
}

// --- 2. Every spec file is in one of the test tables ----------------------------------------
function filesIn(dir, filter = () => true) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(path, filter) : filter(path) ? [path] : [];
  });
}
const toPosix = (path) => relative('.', path).split(sep).join('/');

for (const spec of filesIn('tests', (p) => p.endsWith('.spec.ts')).map(toPosix)) {
  if (!readme.includes(`\`${spec}\``)) problems.push(`README test tables do not mention ${spec}`);
}

// --- 3. Every source file is in "Project structure" ------------------------------------------
for (const dir of ['api', 'pages', 'utils', '.github/workflows']) {
  for (const file of filesIn(dir).map((p) => p.split(sep).pop())) {
    if (!readme.includes(file)) problems.push(`README "Project structure" does not list ${dir}/${file}`);
  }
}

// --- 4. Every npm script is documented ------------------------------------------------------
const scripts = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).scripts ?? {});
for (const name of scripts) {
  const command = name === 'test' ? 'npm test' : `npm run ${name}`;
  if (!readme.includes(command)) problems.push(`README "Running the tests" does not mention \`${command}\``);
}

// --- 5. Every skill is listed ---------------------------------------------------------------
for (const skill of readdirSync('.claude/skills', { withFileTypes: true }).filter((e) => e.isDirectory())) {
  if (!readme.includes(`\`${skill.name}\``)) problems.push(`README "AI-assisted workflow" does not list the skill ${skill.name}`);
}

// --- Result ---------------------------------------------------------------------------------
if (problems.length > 0) {
  console.error(`README.md is out of date (${problems.length} problem${problems.length > 1 ? 's' : ''}):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(`README.md is up to date (${ui} UI test cases, ${api} API tests, ${total} test runs).`);
