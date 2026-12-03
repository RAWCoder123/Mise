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
  // Cambridge/Collins-labeled tonne / metric ton spellings collapse onto tonne
  // for recipe identity (same family as metric ton / metric tonne).
  tonne: "tonne",
  tonnes: "tonne",
  "metric ton": "tonne",
  "metric tons": "tonne",
  "metric tonne": "tonne",
  "metric tonnes": "tonne",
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
  // Match operationalMapping normalizeUnit and SQL
  // private.normalize_standard_unit_key: strip periods so "tonne." /
  // "metric ton." collapse onto the same identities.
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
