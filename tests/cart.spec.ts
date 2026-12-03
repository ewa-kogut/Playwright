import { test, expect } from '@playwright/test';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { TestData, findProductInStock } from '../utils/TestData';
import { Timeouts } from '../utils/Timeouts';
import { formatPrice } from '../utils/Price';

let product: string;
let productPage: ProductPage;
let cartPage: CartPage;
let unitPrice: number;

// Every test starts on the page of a product that is in stock (picked through the API, see
// findProductInStock). The price is read from the page instead of being hard-coded, because
// the demo data can change; the tests check the cart's arithmetic.
test.beforeEach(async ({ page, request }) => {
  productPage = new ProductPage(page);
  cartPage = new CartPage(page);
  const inStock = await findProductInStock(request);
  product = inStock.name;

  await productPage.goto(inStock.id);
  await expect(productPage.productName).toHaveText(product, { timeout: Timeouts.NAVIGATION });
  // Fails fast with a clear message if the product sold out in the meantime, instead of
  // a click that waits for a disabled button until the test times out.
  await expect(productPage.addToCartButton).toBeEnabled();
  unitPrice = await productPage.getUnitPrice();
});

test('adding a product shows a confirmation and updates the cart icon', async () => {
  await productPage.addToCart();

  await expect(productPage.addedToCartToast).toContainText(TestData.Messages.PRODUCT_ADDED);
  await expect(cartPage.cartQuantity).toHaveText('1');
});

test('cart shows the product with its quantity, price and total', async () => {
  await productPage.addToCart(2);
  await expect(cartPage.cartQuantity).toHaveText('2');

  await cartPage.open();

  await expect(cartPage.quantityOf(product)).toHaveValue('2', { timeout: Timeouts.NAVIGATION });
  await expect(cartPage.priceOf(product)).toHaveText(formatPrice(unitPrice));
  await expect(cartPage.lineTotalOf(product)).toHaveText(formatPrice(unitPrice * 2));
  await expect(cartPage.cartTotal).toHaveText(formatPrice(unitPrice * 2));
});

test('changing the quantity in the cart updates the totals', async () => {
  await productPage.addToCart();
  await expect(cartPage.cartQuantity).toHaveText('1');
  await cartPage.open();
  await expect(cartPage.quantityOf(product)).toHaveValue('1', { timeout: Timeouts.NAVIGATION });

  await cartPage.setQuantity(product, 3);

  await expect(cartPage.lineTotalOf(product)).toHaveText(formatPrice(unitPrice * 3));
  await expect(cartPage.cartTotal).toHaveText(formatPrice(unitPrice * 3));
  await expect(cartPage.cartQuantity).toHaveText('3');
});

test('removing the only product empties the cart', async () => {
  await productPage.addToCart();
  await expect(cartPage.cartQuantity).toHaveText('1');
  await cartPage.open();
  await expect(cartPage.row(product)).toBeVisible({ timeout: Timeouts.NAVIGATION });

  await cartPage.remove(product);

  await expect(cartPage.emptyMessage).toBeVisible();
  await expect(cartPage.row(product)).toHaveCount(0);
  await expect(cartPage.cartQuantity).toHaveCount(0);
});
