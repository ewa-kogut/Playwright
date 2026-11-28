import { type Locator, type Page } from '@playwright/test';

export class HomePage {
  // `readonly` is TypeScript's version of Java's `final`.
  readonly page: Page;
  readonly productNames: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly searchCaption: Locator;
  readonly searchResetButton: Locator;
  readonly noResultsMessage: Locator;
  readonly productPrices: Locator;
  readonly sortSelect: Locator;

  constructor(page: Page) {
    this.page = page;
    // Locators are lazy, so it is safe to create them here,
    // before the page has even been opened.
    this.productNames = page.getByTestId('product-name');
    this.searchInput = page.getByTestId('search-query');
    this.searchButton = page.getByTestId('search-submit');
    this.searchCaption = page.getByTestId('search-caption');
    this.searchResetButton = page.getByTestId('search-reset');
    this.noResultsMessage = page.getByTestId('no-results');
    this.productPrices = page.getByTestId('product-price');
    this.sortSelect = page.getByTestId('sort');
  }

  async goto() {
    await this.page.goto('/');
  }

  async search(term: string) {
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  async sortBy(option: 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc') {
    await this.sortSelect.selectOption(option);
  }

  async clearSearch() {
    await this.searchResetButton.click();
  }

  // Returns prices as numbers, e.g. "$14.15" -> 14.15
  async getPrices(): Promise<number[]> {
    const texts = await this.productPrices.allInnerTexts();
    return texts.map(text => Number(text.replace('$', '')));
  }

  async clickProductByName(name: string) {
    await this.productNames.filter({ hasText: name }).click();
  }
}
