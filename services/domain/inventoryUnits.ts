import { normalizeOperationalQuantity } from "./operationalMapping";

const unitAliases: Readonly<Record<string, string>> = {
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
  kg: "kg",
  kgs: "kg",
  kilogram: "kg",
  kilograms: "kg",
  g: "g",
  gram: "g",
  grams: "g",
  ml: "ml",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",
  l: "l",
  liter: "l",
  liters: "l",
  litre: "l",
  litres: "l",
  tsp: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tbsp: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  "fl oz": "fl oz",
  "fluid ounce": "fl oz",
  "fluid ounces": "fl oz",
  ea: "each",
  each: "each",
  count: "each",
  unit: "each",
  units: "each",
  case: "case",
  cases: "case",
  pack: "pack",
  packs: "pack",
  head: "head",
  heads: "head"
};

/**
 * Mirrors `private.canonical_unit_for_standard_unit` so client compatibility
 * matches hosted purchase-authority unit checks.
 */
const STANDARD_CANONICAL_UNITS: Readonly<Record<string, "g" | "ml" | "each">> = {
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

export function canonicalInventoryUnit(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
  return unitAliases[normalized] ?? normalized;
}

export function standardCanonicalUnit(value: string | null | undefined): "g" | "ml" | "each" | null {
  const normalized = value?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
  return STANDARD_CANONICAL_UNITS[normalized] ?? null;
}

/**
 * Recipe and inventory units are compatible when they share an alias, or when
 * both resolve to the same standard canonical dimension (g / ml / each).
 *
 * When `inventoryCanonicalUnit` is a verified hosted canonical unit, recipe
 * standard units may also match that authority — mirroring
 * `private.purchase_units_compatible`.
 *
 * Pack-like or unknown units stay fail-closed unless the labels match exactly.
 * Mass↔volume still requires verified density and is intentionally excluded.
 */
export function inventoryUnitsAreCompatible(
  inventoryUnit: string | null | undefined,
  recipeUnit: string | null | undefined,
  inventoryCanonicalUnit?: string | null
) {
  const inventoryKey = canonicalInventoryUnit(inventoryUnit);
  const recipeKey = canonicalInventoryUnit(recipeUnit);
  if (!inventoryKey || !recipeKey) return false;
  if (inventoryKey === recipeKey) return true;

  const recipeCanonical = standardCanonicalUnit(recipeUnit);
  if (!recipeCanonical) return false;

  if (
    inventoryCanonicalUnit === "g" ||
    inventoryCanonicalUnit === "ml" ||
    inventoryCanonicalUnit === "each"
  ) {
    return recipeCanonical === inventoryCanonicalUnit;
  }

  const inventoryCanonical = standardCanonicalUnit(inventoryUnit);
  return inventoryCanonical !== null && inventoryCanonical === recipeCanonical;
}

/**
 * Converts a recipe quantity into the inventory storage unit for same-dimension
 * standard units. Returns null when conversion is impossible (unknown unit,
 * pack unit, or cross-dimension without density).
 */
export function convertRecipeQuantityToInventoryUnit(
  quantity: number,
  recipeUnit: string | null | undefined,
  inventoryUnit: string | null | undefined
): number | null {
  if (!Number.isFinite(quantity) || quantity < 0) return null;
  if (!recipeUnit?.trim() || !inventoryUnit?.trim()) return null;

  if (canonicalInventoryUnit(recipeUnit) === canonicalInventoryUnit(inventoryUnit)) {
    return quantity;
  }

  const recipeCanonical = normalizeOperationalQuantity({
    quantity,
    unit: recipeUnit
  });
  const inventoryPerUnit = normalizeOperationalQuantity({
    quantity: 1,
    unit: inventoryUnit
  });
  if (
    !recipeCanonical.ok ||
    recipeCanonical.quantity === null ||
    recipeCanonical.unit === null ||
    !inventoryPerUnit.ok ||
    inventoryPerUnit.quantity === null ||
    inventoryPerUnit.unit === null
  ) {
    return null;
  }
  if (recipeCanonical.unit !== inventoryPerUnit.unit) return null;
  if (inventoryPerUnit.quantity <= 0) return null;

  const converted = recipeCanonical.quantity / inventoryPerUnit.quantity;
  if (!Number.isFinite(converted) || converted < 0) return null;
  return converted;
}

/**
 * Recipe quantity in inventory units when units are compatible; otherwise null
 * so callers can skip the mapping fail-closed.
 */
export function recipeQuantityInInventoryUnit(input: {
  quantity: number;
  recipeUnit: string | null | undefined;
  inventoryUnit: string | null | undefined;
  inventoryCanonicalUnit?: string | null;
}): number | null {
  if (
    !inventoryUnitsAreCompatible(
      input.inventoryUnit,
      input.recipeUnit,
      input.inventoryCanonicalUnit
    )
  ) {
    return null;
  }
  return convertRecipeQuantityToInventoryUnit(
    input.quantity,
    input.recipeUnit,
    input.inventoryUnit
  );
}
