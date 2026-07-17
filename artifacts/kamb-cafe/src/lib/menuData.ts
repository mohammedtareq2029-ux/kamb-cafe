// ─── Shared menu data & localStorage price helpers ────────────────────────────
// Both the main site (Home) and the Admin panel import from here.

export interface MenuItem  { name: string; price: number }
export type   MenuData     = Record<string, MenuItem[]>

/** Default (hardcoded) menu — never mutated at runtime. */
export const DEFAULT_MENU: MenuData = {
  'مشروبات ساخنة': [
    { name: 'إسبريسو',   price: 35 },
    { name: 'لاتيه',     price: 50 },
    { name: 'كابتشينو',  price: 50 },
    { name: 'أمريكانو',  price: 40 },
  ],
  'مشروبات باردة وماتشا': [
    { name: 'آيس لاتيه',        price: 55 },
    { name: 'سبانش لاتيه بارد', price: 60 },
    { name: 'آيس ماتشا لاتيه', price: 65 },
    { name: 'موهيتو منعش',      price: 45 },
  ],
  'سندوتشات وخفايف': [
    { name: 'سندوتش تيركي مدخن', price: 70 },
    { name: 'كرواسون جبنة',      price: 40 },
    { name: 'سندوتش كلوب',       price: 80 },
  ],
  'الحلويات': [
    { name: 'مولتن كيك', price: 60 },
    { name: 'تشيز كيك',  price: 65 },
    { name: 'براونيز',   price: 45 },
  ],
};

/** localStorage key for admin price overrides. */
export const PRICES_KEY = 'kamb_menu_prices';

/** Read saved price overrides (name → price). Returns {} if nothing stored. */
export function loadPriceOverrides(): Record<string, number> {
  try {
    const raw = localStorage.getItem(PRICES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/** Persist price overrides map to localStorage. */
export function savePriceOverrides(prices: Record<string, number>): void {
  localStorage.setItem(PRICES_KEY, JSON.stringify(prices));
}

/** Remove all overrides and restore defaults. */
export function resetPriceOverrides(): void {
  localStorage.removeItem(PRICES_KEY);
}

/**
 * Returns the full menu with any admin price overrides applied.
 * Safe to call on every render — reads localStorage synchronously.
 */
export function getMenuWithPrices(): MenuData {
  const overrides = loadPriceOverrides();
  return Object.fromEntries(
    Object.entries(DEFAULT_MENU).map(([cat, items]) => [
      cat,
      items.map(item => ({
        ...item,
        price: overrides[item.name] ?? item.price,
      })),
    ])
  );
}
