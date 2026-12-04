import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { API_URL } from './ApiUrl';

// The product fields the tests use. The API returns more.
export type Product = {
  id: string;
  name: string;
  price: number;
  in_stock: boolean;
  is_rental: boolean;
  category: { id: string; slug: string };
  brand: { id: string; name: string };
};

export type ProductSort = 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc';

// Filters of the product list. Products belong to sub-categories (e.g. "Pliers"), and filtering
// by a top-level category id such as Hand Tools returns nothing, so use a sub-category id.
export type ProductFilter = {
  page?: number;
  sort?: ProductSort;
  categoryId?: string;
  brandId?: string;
  rental?: boolean;
  price?: { min: number; max: number };
};

// API objects work like Page Objects: they know the endpoints and send requests,
// tests check the responses. Methods return the raw response, so tests can assert
// on status codes as well as on the body.
export class ProductsApi {
  constructor(private readonly request: APIRequestContext) {}

  async list(filter: ProductFilter = {}): Promise<APIResponse> {
    // Translates the readable filter into the API's query parameter names.
    const params: Record<string, string | number | boolean> = {};
    if (filter.page !== undefined) params.page = filter.page;
    if (filter.sort) params.sort = filter.sort;
    if (filter.categoryId) params.by_category = filter.categoryId;
    if (filter.brandId) params.by_brand = filter.brandId;
    if (filter.rental !== undefined) params.is_rental = filter.rental;
    if (filter.price) params.between = `price,${filter.price.min},${filter.price.max}`;

    return this.request.get(`${API_URL}/products`, { params, headers: { Accept: 'application/json' } });
  }

  async get(id: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/products/${id}`, { headers: { Accept: 'application/json' } });
  }

  async related(id: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/products/${id}/related`, { headers: { Accept: 'application/json' } });
  }

  async search(query: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/products/search`, {
      params: { q: query },
      headers: { Accept: 'application/json' },
    });
  }
}
