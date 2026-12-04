import { test, expect } from '@playwright/test';
import { CategoryPage } from '../../pages/CategoryPage';
import { TestData } from '../../utils/TestData';
import { Timeouts } from '../../utils/Timeouts';

let powerTools: CategoryPage;

test.beforeEach(async ({ page }) => {
  powerTools = new CategoryPage(page, 'power-tools');
});

test('the Power Tools category can be opened from the Categories menu', async ({ page }) => {
  await powerTools.openFromMenu();

  await expect(page).toHaveURL(/\/category\/power-tools/, { timeout: Timeouts.NAVIGATION });
  await expect(powerTools.pageTitle).toHaveText('Category: Power Tools', { timeout: Timeouts.NAVIGATION });
});

test('the Power Tools category shows its products', async () => {
  await powerTools.goto();

  await expect(powerTools.productNames).toHaveCount(8, { timeout: Timeouts.PRODUCT_LIST });
});

test('filtering Power Tools by Drill shows only drills', async () => {
  await powerTools.goto();
  await expect(powerTools.productNames).toHaveCount(8, { timeout: Timeouts.PRODUCT_LIST });

  await powerTools.filterBy(TestData.SubCategories.DRILL);

  await expect(async () => {
    const names = await powerTools.productNames.allInnerTexts();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(name).toContain(TestData.SubCategories.DRILL);
    }
  }).toPass({ timeout: Timeouts.PRODUCT_LIST });
});

test('clicking a power tool opens its details page', async ({ page }) => {
  await powerTools.goto();

  await powerTools.clickProductByName(TestData.Products.CIRCULAR_SAW);

  await expect(page).toHaveURL(/\/product\//, { timeout: Timeouts.NAVIGATION });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TestData.Products.CIRCULAR_SAW, { timeout: Timeouts.NAVIGATION });
});
