import { test, expect } from '@playwright/test';
import { CategoryPage } from '../../pages/CategoryPage';
import { TestData } from '../../utils/TestData';
import { Timeouts } from '../../utils/Timeouts';

let specialTools: CategoryPage;

test.beforeEach(async ({ page }) => {
  specialTools = new CategoryPage(page, 'special-tools');
});

test('the Special Tools category can be opened from the Categories menu', async ({ page }) => {
  await specialTools.openFromMenu();

  await expect(page).toHaveURL(/\/category\/special-tools/, { timeout: Timeouts.NAVIGATION });
  await expect(specialTools.pageTitle).toHaveText('Category: Special Tools', { timeout: Timeouts.NAVIGATION });
});

// This category has no products on the demo site.
// If products are added there one day, this test will fail and needs updating.
test('the Special Tools category shows a no products message', async () => {
  await specialTools.goto();

  await expect(specialTools.emptyMessage).toHaveText(TestData.Messages.NO_PRODUCTS, { timeout: Timeouts.PRODUCT_LIST });
  await expect(specialTools.productNames).toHaveCount(0);
});
