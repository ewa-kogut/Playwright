import { type Locator, type Page } from '@playwright/test';

// Product details page, e.g. /product/<id>. Product ids change after every database reset
// of the demo site, so an id always comes from the API at run time, never from the code.
export class ProductPage {
  readonly page: Page;
  readonly productName: Locator;
  readonly unitPrice: Locator;
  readonly quantityInput: Locator;
  readonly increaseQuantityButton: Locator;
  readonly addToCartButton: Locator;
  readonly addedToCartToast: Locator;

  constructor(page: Page) {
    this.page = page;
    this.productName = page.getByTestId('product-name');
    // The price without the currency sign, e.g. "14.15".
    this.unitPrice = page.getByTestId('unit-price');
    this.quantityInput = page.getByTestId('quantity');
    this.increaseQuantityButton = page.getByTestId('increase-quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    // The toast has no data-test and no role, so it is found by its id.
    this.addedToCartToast = page.locator('#toast-container');
  }

  async goto(productId: string) {
    await this.page.goto(`/product/${productId}`);
  }

  async getUnitPrice(): Promise<number> {
    return Number(await this.unitPrice.innerText());
  }

  async addToCart(quantity = 1) {
    for (let i = 1; i < quantity; i++) {
      await this.increaseQuantityButton.click();
    }
    await this.addToCartButton.click();
  }
}
