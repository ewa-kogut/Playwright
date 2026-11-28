import { type Locator, type Page } from '@playwright/test';

export class RentalsPage {
  readonly page: Page;
  readonly pageTitle: Locator;
  readonly categoriesMenu: Locator;
  readonly menuLink: Locator;
  readonly rentalNames: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.getByTestId('page-title');
    this.categoriesMenu = page.getByTestId('nav-categories');
    this.menuLink = page.getByTestId('nav-rentals');
    // Rental cards have no data-test on their names, so the card title class is used instead.
    this.rentalNames = page.locator('.card-title');
  }

  async goto() {
    await this.page.goto('/rentals');
  }

  // Rentals is the last entry in the Categories dropdown,
  // so the dropdown has to be opened first.
  async openFromMenu() {
    await this.page.goto('/');
    await this.categoriesMenu.click();
    await this.menuLink.click();
  }

  async clickRentalByName(name: string) {
    await this.rentalNames.filter({ hasText: name }).click();
  }
}
