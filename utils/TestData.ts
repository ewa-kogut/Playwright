import { expect, type APIRequestContext } from '@playwright/test';
import { ProductsApi, type Product } from '../api/ProductsApi';
import { type NewUser } from '../api/UsersApi';

// Fixed test data in one place, so a change on the demo site means one edit here instead of
// searching through the specs. Everything below comes from the live demo data: if the site
// changes a product name or a message, update it here.
// `as const` makes every value a read-only literal, like Java's `static final` constants.
export class TestData {
  // The shop's default page size: the home page and full category pages show 9 products.
  static readonly PAGE_SIZE = 9;

  static readonly Products = {
    COMBINATION_PLIERS: 'Combination Pliers',
    BOLT_CUTTERS: 'Bolt Cutters',
    CIRCULAR_SAW: 'Circular Saw',
    EAR_PROTECTION: 'Ear Protection',
    SAFETY_GOGGLES: 'Safety Goggles',
    SCREWS: 'Screws',
  } as const;

  static readonly SubCategories = {
    HAMMER: 'Hammer',
    DRILL: 'Drill',
    SAFETY_GEAR: 'Safety Gear',
  } as const;

  static readonly RENTALS = ['Excavator', 'Bulldozer', 'Crane'] as const;

  static readonly Search = {
    EXISTING: 'pliers',
    UNKNOWN: 'zzzznotfound',
  } as const;

  // Exact texts shown by the site or returned by its API.
  static readonly Messages = {
    NO_PRODUCTS: 'There are no products found.',
    INVALID_LOGIN: 'Invalid email or password',
    PRODUCT_ADDED: 'Product added to shopping cart.',
    CART_EMPTY: 'The cart is empty. Nothing to display.',
    PAYMENT_SUCCESS: 'Payment was successful',
    ORDER_CONFIRMED: 'Thanks for your order!',
    ITEM_NOT_FOUND: 'Requested item not found',
    DUPLICATE_EMAIL: 'A customer with this email address already exists.',
    INVALID_PRODUCT_ID: 'The selected product id is invalid.',
    MIN_QUANTITY: 'The quantity field must be at least 1.',
  } as const;

  // An id that belongs to no product, category or cart.
  static readonly UNKNOWN_ID = 'does-not-exist';

  // For negative login tests. The account does not exist, so failed logins with it
  // can never lock a real account.
  static readonly NonExistentAccount = {
    EMAIL: 'nobody@example.com',
    PASSWORD: 'wrong-password-123',
  } as const;

  // Billing address for checkout. The shop looks up the postcode and fills in street and city
  // by itself, so only the fields the lookup needs are given here.
  static readonly BILLING_ADDRESS = {
    country: 'Poland',
    postalCode: '00-001',
    houseNumber: '10',
  } as const;

  // Values of the payment method <select>.
  static readonly PaymentMethods = {
    CASH_ON_DELIVERY: 'cash-on-delivery',
  } as const;
}

export type Guest = { email: string; first_name: string; last_name: string };

// Unique part of generated e-mail addresses, so tests running in parallel never collide.
function uniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// A brand-new throwaway user for API tests: unique e-mail on example.com (a domain reserved
// for examples, so no real mailbox gets anything) and a random password that meets the
// shop's rules (upper- and lowercase letter, number, symbol, 8+ characters).
// API tests never use the real test account from Credentials.
export function newTestUser(): NewUser {
  return {
    first_name: 'Api',
    last_name: 'Tester',
    email: `api-test-${uniqueId()}@example.com`,
    password: `Aa1!${Math.random().toString(36).slice(2, 12)}`,
  };
}

// A guest for checkout without an account, also on example.com.
export function newGuest(): Guest {
  return {
    email: `guest-${uniqueId()}@example.com`,
    first_name: 'Guest',
    last_name: 'Tester',
  };
}

// A product that can be put in the cart right now. Stock on the shared demo site changes
// (other people buy things, and so do the checkout tests), so cart and checkout tests ask
// the API for a product in stock instead of hard-coding one that may be sold out.
export async function findProductInStock(request: APIRequestContext): Promise<Product> {
  const response = await new ProductsApi(request).list();
  expect(response.status(), 'product list used to pick test data').toBe(200);

  const products: Product[] = (await response.json()).data;
  const product = products.find((p) => p.in_stock && !p.is_rental);
  expect(product, 'a product in stock on the first page of the shop').toBeDefined();
  return product!;
}
