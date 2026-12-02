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
  // US fluid ounce identity (compact vendor spellings collapse here).
  "fl oz": "fl oz",
  floz: "fl oz",
  flozs: "fl oz",
  "fl ozs": "fl oz",
  "fluid oz": "fl oz",
  "fluid ounce": "fl oz",
  "fluid ounces": "fl oz",
  fluidounce: "fl oz",
  fluidounces: "fl oz",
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
  // private.normalize_standard_unit_key: strip periods so "fl.oz" / "fl. oz"
  // collapse onto the same identity as "floz" / "fl oz".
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
