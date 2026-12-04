import { test, expect } from '@playwright/test';
import { ProductsApi, type Product } from '../../api/ProductsApi';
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
  const response = await productsApi.get(TestData.UNKNOWN_ID);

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

test('products can be sorted by price from high to low', async () => {
  const response = await productsApi.list({ sort: 'price,desc' });

  expect(response.status()).toBe(200);
  const prices: number[] = (await response.json()).data.map((p: Product) => p.price);
  expect(prices).toEqual([...prices].sort((a, b) => b - a));
});

test('the second page has no products from the first page', async () => {
  // A fixed sort order, so both requests page through the same list.
  const first = await productsApi.list({ sort: 'name,asc', page: 1 });
  expect(first.status()).toBe(200);
  const firstIds = (await first.json()).data.map((p: Product) => p.id);

  const response = await productsApi.list({ sort: 'name,asc', page: 2 });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.current_page).toBe(2);
  expect(body.data.length).toBeGreaterThan(0);
  for (const product of body.data) {
    expect(firstIds).not.toContain(product.id);
  }
});

test('rental filter returns only rentals', async () => {
  const response = await productsApi.list({ rental: true });

  expect(response.status()).toBe(200);
  const { data } = await response.json();
  expect(data.length).toBeGreaterThan(0);
  for (const product of data) {
    expect(product.is_rental).toBe(true);
  }
});

test('category filter returns only products from that category', async () => {
  // The category comes from a real product, so the test does not depend on a hard-coded id.
  const category = (await firstProduct()).category;

  const response = await productsApi.list({ categoryId: category.id });

  expect(response.status()).toBe(200);
  const { data } = await response.json();
  expect(data.length).toBeGreaterThan(0);
  for (const product of data) {
    expect(product.category.slug).toBe(category.slug);
  }
});

test('brand filter returns only products of that brand', async () => {
  const brand = (await firstProduct()).brand;

  const response = await productsApi.list({ brandId: brand.id });

  expect(response.status()).toBe(200);
  const { data } = await response.json();
  expect(data.length).toBeGreaterThan(0);
  for (const product of data) {
    expect(product.brand.name).toBe(brand.name);
  }
});

test('price filter returns only products in the price range', async () => {
  // A range around a real product's price, so at least that product must be in the result.
  const target = await firstProduct();
  const price = { min: Math.floor(target.price), max: Math.ceil(target.price) + 1 };

  const response = await productsApi.list({ price });

  expect(response.status()).toBe(200);
  const { data } = await response.json();
  expect(data.map((p: Product) => p.id)).toContain(target.id);
  for (const product of data) {
    expect(product.price).toBeGreaterThanOrEqual(price.min);
    expect(product.price).toBeLessThanOrEqual(price.max);
  }
});

test('related products do not include the product itself', async () => {
  const target = await firstProduct();

  const response = await productsApi.related(target.id);

  expect(response.status()).toBe(200);
  const related: Product[] = await response.json();
  expect(related.map((p) => p.id)).not.toContain(target.id);
});

test('a page after the last one is empty', async () => {
  const response = await productsApi.list({ page: 999 });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data).toEqual([]);
  // The real page count is still reported, so a client can go back to the last page.
  expect(body.last_page).toBeLessThan(999);
});

test('an unknown category returns an empty list, not an error', async () => {
  const response = await productsApi.list({ categoryId: TestData.UNKNOWN_ID });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data).toEqual([]);
  expect(body.total).toBe(0);
});

test('search with no match returns an empty list', async () => {
  const response = await productsApi.search(TestData.Search.UNKNOWN);

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data).toEqual([]);
  expect(body.total).toBe(0);
});

async function firstProduct(): Promise<Product> {
  const response = await productsApi.list();
  expect(response.status(), 'product list used to pick test data').toBe(200);
  return (await response.json()).data[0];
}
