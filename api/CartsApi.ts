import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { API_URL } from './ApiUrl';

// The cart fields the tests use. The API returns more (discounts, location, the full product).
export type CartItem = { product_id: string; quantity: number };
export type Cart = { id: string; cart_items: CartItem[] };

// Carts are anonymous: anyone can create one, and only its id is needed to change it.
// That is how the shop's guest checkout works, so these tests need no login.
export class CartsApi {
  constructor(private readonly request: APIRequestContext) {}

  async create(): Promise<APIResponse> {
    return this.request.post(`${API_URL}/carts`, { headers: { Accept: 'application/json' } });
  }

  async get(cartId: string): Promise<APIResponse> {
    return this.request.get(`${API_URL}/carts/${cartId}`, { headers: { Accept: 'application/json' } });
  }

  // Adding a product that is already in the cart adds the new quantity to the old one.
  async addItem(cartId: string, productId: string, quantity: number): Promise<APIResponse> {
    return this.request.post(`${API_URL}/carts/${cartId}`, {
      data: { product_id: productId, quantity },
      headers: { Accept: 'application/json' },
    });
  }

  // Sets the quantity, unlike addItem(), which adds to it.
  async updateQuantity(cartId: string, productId: string, quantity: number): Promise<APIResponse> {
    return this.request.put(`${API_URL}/carts/${cartId}/product/quantity`, {
      data: { product_id: productId, quantity },
      headers: { Accept: 'application/json' },
    });
  }

  async removeItem(cartId: string, productId: string): Promise<APIResponse> {
    return this.request.delete(`${API_URL}/carts/${cartId}/product/${productId}`, {
      headers: { Accept: 'application/json' },
    });
  }

  async delete(cartId: string): Promise<APIResponse> {
    return this.request.delete(`${API_URL}/carts/${cartId}`, { headers: { Accept: 'application/json' } });
  }
}
