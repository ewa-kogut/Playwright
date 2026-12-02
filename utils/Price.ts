// Formats an amount the way the shop shows it, e.g. 28.3 -> "$28.30".
// Rounds to whole cents first, so 14.15 * 3 (= 42.449999...) still shows as "$42.45".
export function formatPrice(amount: number): string {
  return `$${(Math.round(amount * 100) / 100).toFixed(2)}`;
}
