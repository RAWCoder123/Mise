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
  // Cup identity (Cambridge/Oxford-labeled cupful amount words collapse here).
  cup: "cup",
  cups: "cup",
  cupful: "cup",
  cupfuls: "cup",
  cupsful: "cup",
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

function asciiLowerCLocale(value: string) {
  // Only A-Z, matching `lower(... collate "C")` / MISE-005D.
  return value.replace(/[A-Z]/g, (character) => character.toLowerCase());
}

export function canonicalInventoryUnit(value: string | null | undefined) {
  // Match operationalMapping normalizeUnit and SQL
  // private.normalize_standard_unit_key: strip periods so "cupful."
  // / "cupsful." collapse onto the same identities. Locale-pinned like MISE-005D.
  const normalized =
    asciiLowerCLocale(value?.trim() ?? "")
      .replace(/\./g, "")
      .replace(/\s+/g, " ") || "";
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
