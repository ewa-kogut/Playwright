import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { Timeouts } from '../utils/Timeouts';

let homePage: HomePage;

// Runs before every test in this file, like JUnit's @BeforeEach.
// Each test still gets its own fresh `page`, so tests stay independent.
test.beforeEach(async ({ page }) => {
  homePage = new HomePage(page);
  await homePage.goto();
});

test('home page shows the product list', async ({ page }) => {
  await expect(page).toHaveTitle(/Practice Software Testing/, { timeout: Timeouts.NAVIGATION });

  // expect(...) retries until it passes or times out (5s by default).
  // This replaces WebDriverWait + ExpectedConditions.
  await expect(homePage.productNames.first()).toBeVisible({ timeout: Timeouts.PRODUCT_LIST });
  await expect(homePage.productNames).toHaveCount(9, { timeout: Timeouts.PRODUCT_LIST });
});

test('searching for a product narrows the list', async () => {
  await homePage.search('pliers');

  await expect(homePage.searchCaption).toContainText('pliers', { timeout: Timeouts.PRODUCT_LIST });
  await expect(homePage.productNames.first()).toContainText('Pliers', { timeout: Timeouts.PRODUCT_LIST });
});

test('searching for an unknown product shows a no results message', async () => {
  await homePage.search('zzzznotfound');

  await expect(homePage.noResultsMessage).toHaveText('There are no products found.', { timeout: Timeouts.PRODUCT_LIST });
  await expect(homePage.productNames).toHaveCount(0, { timeout: Timeouts.PRODUCT_LIST });
});

test('clearing the search restores the product list', async () => {
  // First make sure the search really changed the list.
  await homePage.search('zzzznotfound');
  await expect(homePage.productNames).toHaveCount(0, { timeout: Timeouts.PRODUCT_LIST });

  await homePage.clearSearch();

  await expect(homePage.searchInput).toHaveValue('');
  await expect(homePage.productNames).toHaveCount(9, { timeout: Timeouts.PRODUCT_LIST });
});

test('products can be sorted by price from low to high', async () => {
  await expect(homePage.productNames).toHaveCount(9, { timeout: Timeouts.PRODUCT_LIST });

  await homePage.sortBy('price,asc');

  // Reading texts does not wait for the list to reload,
  // so toPass() repeats the whole block until it succeeds.
  await expect(async () => {
    const prices = await homePage.getPrices();
    expect(prices).toHaveLength(9);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  }).toPass({ timeout: Timeouts.PRODUCT_LIST });
});

test('products can be sorted by price from high to low', async () => {
  await expect(homePage.productNames).toHaveCount(9, { timeout: Timeouts.PRODUCT_LIST });

  await homePage.sortBy('price,desc');

  await expect(async () => {
    const prices = await homePage.getPrices();
    expect(prices).toHaveLength(9);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  }).toPass({ timeout: Timeouts.PRODUCT_LIST });
});

test('clicking a product opens its details page', async ({ page }) => {
  await homePage.clickProductByName('Combination Pliers');

  await expect(page).toHaveURL(/\/product\//, { timeout: Timeouts.NAVIGATION });
  // level: 1 means <h1>, so product names in other headings do not match.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Combination Pliers', { timeout: Timeouts.NAVIGATION });
});
