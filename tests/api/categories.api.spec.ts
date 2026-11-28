import { test, expect } from '@playwright/test';
import { CategoriesApi } from '../../api/CategoriesApi';

test('category tree contains the main categories from the menu', async ({ request }) => {
  const categoriesApi = new CategoriesApi(request);

  const response = await categoriesApi.tree();

  expect(response.status()).toBe(200);
  const slugs = (await response.json()).map((c: { slug: string }) => c.slug);
  // Special Tools is in the UI menu but has no products, and the tree leaves it out.
  expect(slugs).toEqual(expect.arrayContaining(['hand-tools', 'power-tools', 'other']));
});
