import { test, expect } from '@playwright/test';
import { CategoryPage } from '../../pages/CategoryPage';
import { TestData } from '../../utils/TestData';
import { Timeouts } from '../../utils/Timeouts';

let other: CategoryPage;

test.beforeEach(async ({ page }) => {
  other = new CategoryPage(page, 'other');
});

test('the Other category can be opened from the Categories menu', async ({ page }) => {
  await other.openFromMenu();

  await expect(page).toHaveURL(/\/category\/other/, { timeout: Timeouts.NAVIGATION });
  await expect(other.pageTitle).toHaveText('Category: Other', { timeout: Timeouts.NAVIGATION });
});

test('the Other category shows a full first page of products', async () => {
  await other.goto();

  await expect(other.productNames).toHaveCount(TestData.PAGE_SIZE, { timeout: Timeouts.PRODUCT_LIST });
});

test('filtering Other by Safety Gear hides fasteners', async () => {
  await other.goto();
  await expect(other.productNames).toHaveCount(TestData.PAGE_SIZE, { timeout: Timeouts.PRODUCT_LIST });

  await other.filterBy(TestData.SubCategories.SAFETY_GEAR);

  // Safety gear names have no common word, so the test checks one item that must stay
  // and one fastener that must disappear.
  await expect(other.productNames.filter({ hasText: TestData.Products.SCREWS })).toHaveCount(0, { timeout: Timeouts.PRODUCT_LIST });
  await expect(other.productNames.filter({ hasText: TestData.Products.SAFETY_GOGGLES })).toBeVisible({ timeout: Timeouts.PRODUCT_LIST });
});

test('clicking an item in Other opens its details page', async ({ page }) => {
  await other.goto();

  await other.clickProductByName(TestData.Products.EAR_PROTECTION);

  await expect(page).toHaveURL(/\/product\//, { timeout: Timeouts.NAVIGATION });
  await expect(page.getByRole('heading', { level: 1 })).toContainText(TestData.Products.EAR_PROTECTION, { timeout: Timeouts.NAVIGATION });
});
