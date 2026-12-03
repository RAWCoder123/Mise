/**
 * MISE-005D canonical standard-unit helpers.
 *
 * Mirrors `private.canonical_unit_for_standard_unit` and
 * `private.canonical_quantity_per_standard_unit`. SQL remains authoritative.
 * These helpers exist so TypeScript tests and operational mapping stay on the
 * same COLLATE "C" contract: only ASCII A-Z is lowercased, never
 * toLowerCase / toLocaleLowerCase.
 */

export type CanonicalStandardUnit = "g" | "ml" | "each";

/** ASCII A-Z only, matching `lower(... collate "C")`. */
export function asciiLowerCLocale(value: string): string {
  return value.replace(/[A-Z]/g, (character) => character.toLowerCase());
}

/**
 * Mirrors the SQL key prep: `lower(btrim(coalesce(p_unit, '')) collate "C")`.
 * Does not strip dots or collapse interior whitespace — that is a later
 * normalize_standard_unit_key concern owned by unit-alias tips.
 */
export function normalizeCanonicalStandardUnitKey(
  value: string | null | undefined
): string {
  return asciiLowerCLocale((value ?? "").trim());
}

const CANONICAL_UNIT_BY_KEY: Readonly<Record<string, CanonicalStandardUnit>> = {
  g: "g",
  gram: "g",
  grams: "g",
  kg: "g",
  kilogram: "g",
  kilograms: "g",
  oz: "g",
  ounce: "g",
  ounces: "g",
  lb: "g",
  lbs: "g",
  pound: "g",
  pounds: "g",
  ml: "ml",
  milliliter: "ml",
  milliliters: "ml",
  l: "ml",
  liter: "ml",
  liters: "ml",
  tsp: "ml",
  teaspoon: "ml",
  teaspoons: "ml",
  tbsp: "ml",
  tablespoon: "ml",
  tablespoons: "ml",
  "fl oz": "ml",
  "fluid ounce": "ml",
  "fluid ounces": "ml",
  each: "each",
  ea: "each",
  count: "each",
  unit: "each"
};

const CANONICAL_QUANTITY_BY_KEY: Readonly<Record<string, number>> = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
  oz: 28.349523125,
  ounce: 28.349523125,
  ounces: 28.349523125,
  lb: 453.59237,
  lbs: 453.59237,
  pound: 453.59237,
  pounds: 453.59237,
  ml: 1,
  milliliter: 1,
  milliliters: 1,
  l: 1000,
  liter: 1000,
  liters: 1000,
  tsp: 4.92892159375,
  teaspoon: 4.92892159375,
  teaspoons: 4.92892159375,
  tbsp: 14.78676478125,
  tablespoon: 14.78676478125,
  tablespoons: 14.78676478125,
  "fl oz": 29.5735295625,
  "fluid ounce": 29.5735295625,
  "fluid ounces": 29.5735295625,
  each: 1,
  ea: 1,
  count: 1,
  unit: 1
};

/** Mirrors `private.canonical_unit_for_standard_unit`. */
export function canonicalUnitForStandardUnit(
  value: string | null | undefined
): CanonicalStandardUnit | null {
  const key = normalizeCanonicalStandardUnitKey(value);
  if (key.length === 0) return null;
  return CANONICAL_UNIT_BY_KEY[key] ?? null;
}

/** Mirrors `private.canonical_quantity_per_standard_unit`. */
export function canonicalQuantityPerStandardUnit(
  value: string | null | undefined
): number | null {
  const key = normalizeCanonicalStandardUnitKey(value);
  if (key.length === 0) return null;
  return CANONICAL_QUANTITY_BY_KEY[key] ?? null;
}
