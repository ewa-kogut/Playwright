import { test, expect } from '@playwright/test';
import { CategoryPage } from '../../pages/CategoryPage';
import { TestData } from '../../utils/TestData';
import { Timeouts } from '../../utils/Timeouts';

let handTools: CategoryPage;

test.beforeEach(async ({ page }) => {
  handTools = new CategoryPage(page, 'hand-tools');
});

test('the Hand Tools category can be opened from the Categories menu', async ({ page }) => {
  await handTools.openFromMenu();

  await expect(page).toHaveURL(/\/category\/hand-tools/, { timeout: Timeouts.NAVIGATION });
  await expect(handTools.pageTitle).toHaveText('Category: Hand Tools', { timeout: Timeouts.NAVIGATION });
});

test('the Hand Tools category shows a full first page of products', async () => {
  await handTools.goto();

  // The category has more products than fit on one page, so page 1 is full.
  await expect(handTools.productNames).toHaveCount(TestData.PAGE_SIZE, { timeout: Timeouts.PRODUCT_LIST });
});

test('filtering Hand Tools by Hammer shows only hammers', async () => {
  await handTools.goto();
  await expect(handTools.productNames.first()).toBeVisible({ timeout: Timeouts.PRODUCT_LIST });

  await handTools.filterBy(TestData.SubCategories.HAMMER);

  // /hammer/i ignores case, so "Sledgehammer" also counts.
  await expect(async () => {
    const names = await handTools.productNames.allInnerTexts();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(name).toMatch(/hammer/i);
    }
  }).toPass({ timeout: Timeouts.PRODUCT_LIST });
});

test('clicking a hand tool opens its details page', async ({ page }) => {
  await handTools.goto();

  await handTools.clickProductByName(TestData.Products.BOLT_CUTTERS);

  await expect(page).toHaveURL(/\/product\//, { timeout: Timeouts.NAVIGATION });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TestData.Products.BOLT_CUTTERS, { timeout: Timeouts.NAVIGATION });
});
