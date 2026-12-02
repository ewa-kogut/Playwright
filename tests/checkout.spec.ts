import { test, expect } from '@playwright/test';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { TestData, findProductInStock, newGuest } from '../utils/TestData';
import { Timeouts } from '../utils/Timeouts';

let checkoutPage: CheckoutPage;

// Every test puts one product in stock in the cart and continues as a guest with a new
// example.com address, so checkout needs no account and never touches the real test account.
test.beforeEach(async ({ page, request }) => {
  const productPage = new ProductPage(page);
  const cartPage = new CartPage(page);
  checkoutPage = new CheckoutPage(page);

  const product = await findProductInStock(request);

  await productPage.goto(product.id);
  await expect(productPage.addToCartButton).toBeEnabled({ timeout: Timeouts.NAVIGATION });
  await productPage.addToCart();
  await expect(cartPage.cartQuantity).toHaveText('1', { timeout: Timeouts.NAVIGATION });
  await cartPage.open();
  await cartPage.proceedToCheckout();
  await checkoutPage.continueAsGuest(newGuest());
});

test('guest can place an order paid on delivery', async () => {
  await checkoutPage.fillAddress(TestData.BILLING_ADDRESS);
  await checkoutPage.proceedToPayment();
  await checkoutPage.choosePaymentMethod(TestData.PaymentMethods.CASH_ON_DELIVERY);
  await checkoutPage.checkPayment();
  await expect(checkoutPage.paymentSuccessMessage).toHaveText(TestData.Messages.PAYMENT_SUCCESS, { timeout: Timeouts.NAVIGATION });

  await checkoutPage.confirmOrder();

  await expect(checkoutPage.orderConfirmation).toContainText(TestData.Messages.ORDER_CONFIRMED, { timeout: Timeouts.NAVIGATION });
  // The invoice number grows with every order on the shared site, so only its format is checked.
  await expect(checkoutPage.orderConfirmation).toContainText(/INV-\d+/);
});

test('payment step stays locked until the billing address is complete', async () => {
  await expect(checkoutPage.proceedToPaymentButton).toBeDisabled({ timeout: Timeouts.NAVIGATION });

  await checkoutPage.fillAddress(TestData.BILLING_ADDRESS);

  await expect(checkoutPage.proceedToPaymentButton).toBeEnabled({ timeout: Timeouts.NAVIGATION });
});

test('postcode lookup fills in street and city', async () => {
  await expect(checkoutPage.street).toHaveValue('', { timeout: Timeouts.NAVIGATION });

  await checkoutPage.fillAddress(TestData.BILLING_ADDRESS);

  // The demo's lookup service returns made-up addresses that can change,
  // so the test checks that the fields were filled, not with what.
  await expect(checkoutPage.street).not.toHaveValue('', { timeout: Timeouts.NAVIGATION });
  await expect(checkoutPage.city).not.toHaveValue('');
});
