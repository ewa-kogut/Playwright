import { test, expect } from '@playwright/test';
import { CartsApi, type CartItem } from '../../api/CartsApi';
import { type Product } from '../../api/ProductsApi';
import { TestData, findProductInStock } from '../../utils/TestData';

// Carts are anonymous and every test makes its own, so the tests never share state. The product
// is picked through the API because stock on the shared demo site changes.
let cartsApi: CartsApi;

test.beforeEach(async ({ request }) => {
  cartsApi = new CartsApi(request);
});

test.describe('existing cart', () => {
  let cartId: string;
  let product: Product;

  test.beforeEach(async ({ request }) => {
    product = await findProductInStock(request);
    const created = await cartsApi.create();
    expect(created.status(), 'creating the cart for the test').toBe(201);
    cartId = (await created.json()).id;
  });

  // Not checked: the cart belongs to nobody, and a 404 here only means the test deleted it already.
  test.afterEach(async () => {
    await cartsApi.delete(cartId);
  });

  async function cartItems(): Promise<CartItem[]> {
    const response = await cartsApi.get(cartId);
    expect(response.status(), 'reading the cart').toBe(200);
    return (await response.json()).cart_items;
  }

  test('a new cart is empty', async () => {
    const response = await cartsApi.get(cartId);

    expect(response.status()).toBe(200);
    const cart = await response.json();
    expect(cart.id).toBe(cartId);
    expect(cart.cart_items).toEqual([]);
  });

  test('an added product is in the cart with its quantity', async () => {
    const response = await cartsApi.addItem(cartId, product.id, 2);

    expect(response.status()).toBe(200);
    expect(await cartItems()).toEqual([expect.objectContaining({ product_id: product.id, quantity: 2 })]);
  });

  test('adding the same product again adds up the quantity', async () => {
    expect((await cartsApi.addItem(cartId, product.id, 1)).status()).toBe(200);

    const response = await cartsApi.addItem(cartId, product.id, 2);

    expect(response.status()).toBe(200);
    // One line with the sum, not two lines for the same product.
    expect(await cartItems()).toEqual([expect.objectContaining({ product_id: product.id, quantity: 3 })]);
  });

  test('the quantity of a product can be changed', async () => {
    expect((await cartsApi.addItem(cartId, product.id, 1)).status()).toBe(200);

    const response = await cartsApi.updateQuantity(cartId, product.id, 4);

    expect(response.status()).toBe(200);
    expect(await cartItems()).toEqual([expect.objectContaining({ product_id: product.id, quantity: 4 })]);
  });

  test('a product can be removed from the cart', async () => {
    expect((await cartsApi.addItem(cartId, product.id, 1)).status()).toBe(200);

    const response = await cartsApi.removeItem(cartId, product.id);

    expect(response.status()).toBe(204);
    expect(await cartItems()).toEqual([]);
  });

  test('a deleted cart no longer exists', async () => {
    const response = await cartsApi.delete(cartId);

    expect(response.status()).toBe(204);
    expect((await cartsApi.get(cartId)).status()).toBe(404);
  });

  test('an unknown product cannot be added', async () => {
    const response = await cartsApi.addItem(cartId, TestData.UNKNOWN_ID, 1);

    expect(response.status()).toBe(422);
    // Exact error text from the live API; update it if the site rewords the message.
    expect((await response.json()).errors).toEqual({ product_id: [TestData.Messages.INVALID_PRODUCT_ID] });
    expect(await cartItems()).toEqual([]);
  });

  test('a product cannot be added with quantity 0', async () => {
    const response = await cartsApi.addItem(cartId, product.id, 0);

    expect(response.status()).toBe(422);
    expect((await response.json()).errors).toEqual({ quantity: [TestData.Messages.MIN_QUANTITY] });
    expect(await cartItems()).toEqual([]);
  });

  test('the quantity cannot be changed to 0', async () => {
    expect((await cartsApi.addItem(cartId, product.id, 2)).status()).toBe(200);

    const response = await cartsApi.updateQuantity(cartId, product.id, 0);

    expect(response.status()).toBe(422);
    expect((await response.json()).errors).toEqual({ quantity: [TestData.Messages.MIN_QUANTITY] });
    // The rejected change must leave the old quantity untouched.
    expect(await cartItems()).toEqual([expect.objectContaining({ product_id: product.id, quantity: 2 })]);
  });
});

test.describe('unknown cart', () => {
  test('reading it returns 404', async () => {
    const response = await cartsApi.get(TestData.UNKNOWN_ID);

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ message: TestData.Messages.ITEM_NOT_FOUND });
  });

  // Only the status is checked: the API words this 404 differently on every cart endpoint
  // ("Cart not found", "Cart doesn't exist", ...), so the text says nothing useful.
  test('adding a product to it returns 404', async ({ request }) => {
    const product = await findProductInStock(request);

    const response = await cartsApi.addItem(TestData.UNKNOWN_ID, product.id, 1);

    expect(response.status()).toBe(404);
  });
});
