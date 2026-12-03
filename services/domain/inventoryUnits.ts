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
  // European volume identities (centiliter / deciliter family).
  cl: "cl",
  centiliter: "cl",
  centiliters: "cl",
  centilitre: "cl",
  centilitres: "cl",
  dl: "dl",
  deciliter: "dl",
  deciliters: "dl",
  decilitre: "dl",
  decilitres: "dl",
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
  // Match operationalMapping normalizeUnit and SQL
  // private.normalize_standard_unit_key: strip periods so "cl." / "dl."
  // collapse onto the same identity as "cl" / "dl".
  const normalized =
    value?.trim().toLowerCase().replace(/\./g, "").replace(/\s+/g, " ") ?? "";
  return unitAliases[normalized] ?? normalized;
}

export function inventoryUnitsAreCompatible(
  inventoryUnit: string | null | undefined,
  recipeUnit: string | null | undefined
) {
  const inventoryKey = canonicalInventoryUnit(inventoryUnit);
  const recipeKey = canonicalInventoryUnit(recipeUnit);
  return inventoryKey.length > 0 && inventoryKey === recipeKey;
}
