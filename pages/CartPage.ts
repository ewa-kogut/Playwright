import { type Locator, type Page } from '@playwright/test';
import { TestData } from '../utils/TestData';

// Step 1 of checkout (/checkout): the shopping cart. Also holds the cart icon in the top
// menu, because that is how a user gets here.
export class CartPage {
  readonly page: Page;
  readonly cartLink: Locator;
  readonly cartQuantity: Locator;
  readonly cartTotal: Locator;
  readonly emptyMessage: Locator;
  readonly proceedButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cartLink = page.getByTestId('nav-cart');
    // The number on the cart icon. It is removed when the cart is empty.
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.cartTotal = page.getByTestId('cart-total');
    // The empty-cart text has no data-test.
    this.emptyMessage = page.getByText(TestData.Messages.CART_EMPTY);
    this.proceedButton = page.getByTestId('proceed-1');
  }

  async open() {
    await this.cartLink.click();
  }

  // The table row of one product. The exact title match keeps "Pliers" from also
  // matching "Combination Pliers".
  row(productName: string): Locator {
    return this.page.getByRole('row').filter({
      has: this.page.getByTestId('product-title').getByText(productName, { exact: true }),
    });
  }

  quantityOf(productName: string): Locator {
    return this.row(productName).getByTestId('product-quantity');
  }

  priceOf(productName: string): Locator {
    return this.row(productName).getByTestId('product-price');
  }

  lineTotalOf(productName: string): Locator {
    return this.row(productName).getByTestId('line-price');
  }

  // The cart updates when the quantity field loses focus, hence the Tab.
  async setQuantity(productName: string, quantity: number) {
    await this.quantityOf(productName).fill(String(quantity));
    await this.quantityOf(productName).press('Tab');
  }

  // The remove button has no data-test, so the row's red button class is used.
  async remove(productName: string) {
    await this.row(productName).locator('a.btn-danger').click();
  }

  async proceedToCheckout() {
    await this.proceedButton.click();
  }
}
