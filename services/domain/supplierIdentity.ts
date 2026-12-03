/**
 * MISE-005B supplier identity name helpers.
 *
 * Display names stay human-readable (accents and case preserved). The discovery
 * key folds Latin accents and lowercases under the same COLLATE "C" contract as
 * `private.normalize_supplier_name`. Runtime purchasing and send authority use
 * the durable supplier UUID, never this key.
 *
 * SQL remains authoritative. These helpers exist so demo mode and TypeScript
 * tests stay byte-aligned with the server.
 */

import { foldPurchaseLineAccents } from "./purchaseLines";

/** ASCII whitespace classes matching `[[:space:]]` under COLLATE "C". */
const C_WHITESPACE = /[ \t\n\v\f\r]+/g;

function collapseCLocaleWhitespace(value: string) {
  return value
    .replace(C_WHITESPACE, " ")
    .replace(/^ +/, "")
    .replace(/ +$/, "");
}

function asciiLower(value: string) {
  // Only A-Z, matching `lower(... collate "C")`. Never use toLowerCase/toLocaleLowerCase.
  return value.replace(/[A-Z]/g, (character) => character.toLowerCase());
}

/**
 * Mirrors `private.normalize_supplier_display_name`: NBSP to space, C-locale
 * whitespace collapse, trim. Preserves accents and case. Null when empty.
 */
export function normalizeSupplierDisplayName(value: string): string | null {
  const collapsed = collapseCLocaleWhitespace(value.replace(/\u00a0/g, " "));
  return collapsed === "" ? null : collapsed;
}

/**
 * Mirrors `private.normalize_supplier_name`: display normalize, Latin accent
 * fold, C-locale lower and whitespace. Null when nothing survives.
 */
export function normalizeSupplierName(value: string): string | null {
  const displayName = normalizeSupplierDisplayName(value);
  if (displayName === null) return null;
  const normalized = collapseCLocaleWhitespace(
    asciiLower(foldPurchaseLineAccents(displayName))
  );
  return normalized === "" ? null : normalized;
}
