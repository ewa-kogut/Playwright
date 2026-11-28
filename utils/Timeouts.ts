// All values are in milliseconds.
// `static readonly` is TypeScript's version of Java's `static final`.
export class Timeouts {
  // Waiting for a new page to open (URL, title, main heading).
  static readonly NAVIGATION = 15_000;

  // Waiting for the product list to load, or reload after search or sort.
  static readonly PRODUCT_LIST = 10_000;

  // Emptying the password field after submitting the login form. Kept short on purpose:
  // after a successful login the form is already gone and there is nothing to wait for.
  static readonly FIELD_CLEAR = 1_000;
}
