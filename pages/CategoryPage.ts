import { type Locator, type Page } from '@playwright/test';

// One class for every category page (Hand Tools, Power Tools, Other, Special Tools),
// because they all share the same layout. Only the URL slug and the menu entry differ.
export type CategorySlug = 'hand-tools' | 'power-tools' | 'other' | 'special-tools';

export class CategoryPage {
  readonly page: Page;
  readonly slug: CategorySlug;
  readonly pageTitle: Locator;
  readonly productNames: Locator;
  readonly emptyMessage: Locator;
  readonly categoriesMenu: Locator;
  readonly menuLink: Locator;

  constructor(page: Page, slug: CategorySlug) {
    this.page = page;
    this.slug = slug;
    this.pageTitle = page.getByTestId('page-title');
    this.productNames = page.getByTestId('product-name');
    // Shown instead of the product list when a category has no products.
    this.emptyMessage = page.getByTestId('category-empty');
    this.categoriesMenu = page.getByTestId('nav-categories');
    // Menu entries are named after the slug, e.g. data-test="nav-hand-tools".
    this.menuLink = page.getByTestId(`nav-${slug}`);
  }

  async goto() {
    await this.page.goto(`/category/${this.slug}`);
  }

  // Opens the category the way a user does: Categories menu -> category.
  async openFromMenu() {
    await this.page.goto('/');
    await this.categoriesMenu.click();
    await this.menuLink.click();
  }

  // Ticks a sub-category checkbox in the filters, e.g. "Hammer" or "Drill".
  // exact: true, so "Hammer" does not also match a label like "Claw Hammer".
  async filterBy(subCategory: string) {
    await this.page.getByLabel(subCategory, { exact: true }).check();
  }

  async clickProductByName(name: string) {
    await this.productNames.filter({ hasText: name }).click();
  }
}
