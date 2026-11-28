import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { API_URL } from './ApiUrl';

export class CategoriesApi {
  constructor(private readonly request: APIRequestContext) {}

  // Top-level categories with their sub-categories nested inside.
  async tree(): Promise<APIResponse> {
    return this.request.get(`${API_URL}/categories/tree`, { headers: { Accept: 'application/json' } });
  }
}
