import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { API_URL } from './ApiUrl';

// The product fields the tests use. The API returns more.
export type Product = { id: string; name: string; price: number; in_stock: boolean; is_rental: boolean };

export type ProductSort = 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc';

// API objects work like Page Objects: they know the endpoints and send requests,
// tests check the responses. Methods return the raw response, so tests can assert
// on status codes as well as on the body.
export class ProductsApi {
  constructor(private readonly request: APIRequestContext) {}

  async list(params: { page?: number; sort?: ProductSort } = {}): Promise<APIResponse> {
    return this.request.get(`${API_URL}/products`, { params, headers: { Accept: 'application/json' } });
  }

  async get(id: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/products/${id}`, { headers: { Accept: 'application/json' } });
  }

  async search(query: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/products/search`, {
      params: { q: query },
      headers: { Accept: 'application/json' },
    });
  }
}
