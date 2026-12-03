import { test, expect } from '@playwright/test';
import { ProductsApi } from '../../api/ProductsApi';
import { TestData } from '../../utils/TestData';

let productsApi: ProductsApi;

test.beforeEach(async ({ request }) => {
  productsApi = new ProductsApi(request);
});

test('product list is paginated with 9 products per page', async () => {
  const response = await productsApi.list();

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.current_page).toBe(1);
  // The shop's default page size (the same 9 products the home page shows).
  // Update TestData.PAGE_SIZE if the demo site changes it.
  expect(body.per_page).toBe(TestData.PAGE_SIZE);
  expect(body.data).toHaveLength(body.per_page);
  // The exact total depends on the live demo data, so only check that it is consistent.
  expect(body.total).toBeGreaterThan(body.per_page);
  expect(body.last_page).toBe(Math.ceil(body.total / body.per_page));
});

test('every product in the list has the fields the shop shows', async () => {
  const response = await productsApi.list();

  // Check the status first: on an error the body has no `data`, and the test would fail with a
  // confusing "data is not iterable" instead of showing the real problem (e.g. a 500 from the API).
  expect(response.status()).toBe(200);
  const { data } = await response.json();
  for (const product of data) {
    expect(product).toEqual(expect.objectContaining({
      id: expect.any(String),
      name: expect.any(String),
      price: expect.any(Number),
      category: expect.objectContaining({ slug: expect.any(String) }),
      brand: expect.objectContaining({ name: expect.any(String) }),
    }));
  }
});

test('product details match the product from the list', async () => {
  const list = await productsApi.list();
  expect(list.status()).toBe(200);
  const first = (await list.json()).data[0];

  const response = await productsApi.get(first.id);

  expect(response.status()).toBe(200);
  const product = await response.json();
  expect(product.id).toBe(first.id);
  expect(product.name).toBe(first.name);
  expect(product.price).toBe(first.price);
});

test('unknown product id returns 404', async () => {
  const response = await productsApi.get('does-not-exist');

  expect(response.status()).toBe(404);
  // Exact error text from the live API; update it if the site rewords the message.
  expect(await response.json()).toEqual({ message: TestData.Messages.ITEM_NOT_FOUND });
});

test('search returns only matching products', async () => {
  const response = await productsApi.search(TestData.Search.EXISTING);

  expect(response.status()).toBe(200);
  const { data } = await response.json();
  expect(data.length).toBeGreaterThan(0);
  for (const product of data) {
    expect(product.name).toMatch(new RegExp(TestData.Search.EXISTING, 'i'));
  }
});

test('products can be sorted by price from low to high', async () => {
  const response = await productsApi.list({ sort: 'price,asc' });

  expect(response.status()).toBe(200);
  const prices: number[] = (await response.json()).data.map((p: { price: number }) => p.price);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});
