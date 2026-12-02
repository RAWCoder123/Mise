import {
  convertCanonicalDimension,
  normalizeOperationalQuantity,
  type ItemDensity
} from "./operationalMapping";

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
  ea: "each",
  each: "each",
  unit: "each",
  units: "each",
  case: "case",
  cases: "case",
  pack: "pack",
  packs: "pack",
  head: "head",
  heads: "head"
};

export function canonicalInventoryUnit(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
  return unitAliases[normalized] ?? normalized;
}

/**
 * Recipe and inventory units are compatible when labels match, or when both
 * resolve to mass/volume canonical dimensions and a verified density unlocks
 * g↔ml conversion. Same-dimension alias bridging (oz↔lb) remains owned by the
 * separate same-dimension conversion tip and is intentionally excluded here.
 */
export function inventoryUnitsAreCompatible(
  inventoryUnit: string | null | undefined,
  recipeUnit: string | null | undefined,
  density?: ItemDensity | null
) {
  const inventoryKey = canonicalInventoryUnit(inventoryUnit);
  const recipeKey = canonicalInventoryUnit(recipeUnit);
  if (!inventoryKey || !recipeKey) return false;
  if (inventoryKey === recipeKey) return true;
  if (!inventoryUnit?.trim() || !recipeUnit?.trim()) return false;

  const inventoryCanonical = normalizeOperationalQuantity({
    quantity: 1,
    unit: inventoryUnit
  });
  const recipeCanonical = normalizeOperationalQuantity({
    quantity: 1,
    unit: recipeUnit
  });
  if (
    !inventoryCanonical.ok ||
    !recipeCanonical.ok ||
    inventoryCanonical.unit === null ||
    recipeCanonical.unit === null
  ) {
    return false;
  }
  if (inventoryCanonical.unit === recipeCanonical.unit) return false;
  if (inventoryCanonical.unit === "each" || recipeCanonical.unit === "each") return false;
  if (
    !density ||
    !density.verified ||
    !Number.isFinite(density.gramsPerMilliliter) ||
    density.gramsPerMilliliter <= 0
  ) {
    return false;
  }
  return (
    (inventoryCanonical.unit === "g" && recipeCanonical.unit === "ml") ||
    (inventoryCanonical.unit === "ml" && recipeCanonical.unit === "g")
  );
}

/**
 * Converts a recipe quantity into inventory storage units. Exact label matches
 * pass through. Mass↔volume requires verified density. Same-dimension label
 * differences (oz↔lb) stay fail-closed here so they do not reopen that tip.
 */
export function convertRecipeQuantityToInventoryUnit(
  quantity: number,
  recipeUnit: string | null | undefined,
  inventoryUnit: string | null | undefined,
  density?: ItemDensity | null
): number | null {
  if (!Number.isFinite(quantity) || quantity < 0) return null;
  if (!recipeUnit?.trim() || !inventoryUnit?.trim()) return null;

  if (canonicalInventoryUnit(recipeUnit) === canonicalInventoryUnit(inventoryUnit)) {
    return quantity;
  }

  if (!inventoryUnitsAreCompatible(inventoryUnit, recipeUnit, density)) {
    return null;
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
    inventoryPerUnit.unit === null ||
    inventoryPerUnit.quantity <= 0
  ) {
    return null;
  }

  let quantityInInventoryCanonical = recipeCanonical.quantity;
  if (recipeCanonical.unit !== inventoryPerUnit.unit) {
    const converted = convertCanonicalDimension({
      quantity: recipeCanonical.quantity,
      fromUnit: recipeCanonical.unit,
      toUnit: inventoryPerUnit.unit,
      density: density ?? undefined
    });
    if (!converted.ok || converted.quantity === null) return null;
    quantityInInventoryCanonical = converted.quantity;
  }

  const converted = quantityInInventoryCanonical / inventoryPerUnit.quantity;
  if (!Number.isFinite(converted) || converted < 0) return null;
  return converted;
}
