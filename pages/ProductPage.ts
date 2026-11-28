import { type Locator, type Page } from '@playwright/test';

// Product details page, e.g. /product/<id>. Not used by any test yet —
// it is the starting point for the cart / checkout scenarios on the roadmap.
export class ProductPage {
  readonly page: Page;
  readonly addToCartButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addToCartButton = page.getByTestId('add-to-cart');
  }
}
