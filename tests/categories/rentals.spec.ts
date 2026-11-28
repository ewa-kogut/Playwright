import { test, expect } from '@playwright/test';
import { RentalsPage } from '../../pages/RentalsPage';
import { Timeouts } from '../../utils/Timeouts';

let rentals: RentalsPage;

test.beforeEach(async ({ page }) => {
  rentals = new RentalsPage(page);
});

test('Rentals can be opened from the Categories menu', async ({ page }) => {
  await rentals.openFromMenu();

  await expect(page).toHaveURL(/\/rentals/, { timeout: Timeouts.NAVIGATION });
  await expect(rentals.pageTitle).toHaveText('Rentals', { timeout: Timeouts.NAVIGATION });
});

test('Rentals lists the machines for hire', async () => {
  await rentals.goto();

  await expect(rentals.rentalNames).toHaveText(['Excavator', 'Bulldozer', 'Crane'], { timeout: Timeouts.PRODUCT_LIST });
});

test('clicking a rental opens its details page', async ({ page }) => {
  await rentals.goto();

  await rentals.clickRentalByName('Excavator');

  await expect(page).toHaveURL(/\/product\//, { timeout: Timeouts.NAVIGATION });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Excavator', { timeout: Timeouts.NAVIGATION });
});
