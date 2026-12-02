import { type Locator, type Page } from '@playwright/test';
import { type Guest } from '../utils/TestData';

export type BillingAddress = { country: string; postalCode: string; houseNumber: string };

// Steps 2–4 of checkout (/checkout): sign in or continue as guest, billing address, payment.
// Tests use guest checkout, so no account is needed.
export class CheckoutPage {
  readonly page: Page;

  // Step 2: guest
  readonly guestTab: Locator;
  readonly guestEmail: Locator;
  readonly guestFirstName: Locator;
  readonly guestLastName: Locator;
  readonly guestSubmit: Locator;
  readonly proceedAsGuestButton: Locator;

  // Step 3: billing address
  readonly country: Locator;
  readonly postalCode: Locator;
  readonly houseNumber: Locator;
  readonly street: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly proceedToPaymentButton: Locator;

  // Step 4: payment
  readonly paymentMethod: Locator;
  readonly finishButton: Locator;
  readonly paymentSuccessMessage: Locator;
  readonly orderConfirmation: Locator;

  constructor(page: Page) {
    this.page = page;

    this.guestTab = page.getByRole('tab', { name: 'Continue as Guest' });
    this.guestEmail = page.getByTestId('guest-email');
    this.guestFirstName = page.getByTestId('guest-first-name');
    this.guestLastName = page.getByTestId('guest-last-name');
    this.guestSubmit = page.getByTestId('guest-submit');
    this.proceedAsGuestButton = page.getByTestId('proceed-2-guest');

    this.country = page.getByTestId('country');
    this.postalCode = page.getByTestId('postal_code');
    this.houseNumber = page.getByTestId('house_number');
    this.street = page.getByTestId('street');
    this.city = page.getByTestId('city');
    this.state = page.getByTestId('state');
    this.proceedToPaymentButton = page.getByTestId('proceed-3');

    this.paymentMethod = page.getByTestId('payment-method');
    // The same button is labelled "Check payment" first and "Confirm" after a successful check.
    this.finishButton = page.getByTestId('finish');
    this.paymentSuccessMessage = page.getByTestId('payment-success-message');
    // The confirmation has no data-test, only an id.
    this.orderConfirmation = page.locator('#order-confirmation');
  }

  async continueAsGuest(guest: Guest) {
    await this.guestTab.click();
    await this.guestEmail.fill(guest.email);
    await this.guestFirstName.fill(guest.first_name);
    await this.guestLastName.fill(guest.last_name);
    await this.guestSubmit.click();
    await this.proceedAsGuestButton.click();
  }

  // Only country, postcode and house number are typed: the shop looks up the postcode
  // and fills in street, city and state by itself.
  async fillAddress(address: BillingAddress) {
    await this.country.selectOption({ label: address.country });
    await this.postalCode.fill(address.postalCode);
    await this.houseNumber.fill(address.houseNumber);
  }

  async proceedToPayment() {
    await this.proceedToPaymentButton.click();
  }

  async choosePaymentMethod(method: string) {
    await this.paymentMethod.selectOption(method);
  }

  // Clicks "Check payment". Clicking finishButton again ("Confirm") places the order.
  async checkPayment() {
    await this.finishButton.click();
  }

  async confirmOrder() {
    await this.finishButton.click();
  }
}
