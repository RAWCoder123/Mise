import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  MGS_OZS_LT_LTR_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203050000_mgs_ozs_lt_ltr_standard_units.sql",
    import.meta.url
  ),
  "utf8"
);
const operationalMapping = readFileSync(
  new URL("../services/domain/operationalMapping.ts", import.meta.url),
  "utf8"
);
const inventoryUnits = readFileSync(
  new URL("../services/domain/inventoryUnits.ts", import.meta.url),
  "utf8"
);
const purchaseLineLedger = readFileSync(
  new URL(
    "../supabase/migrations/20260903120000_mise_004c_purchase_line_ledger.sql",
    import.meta.url
  ),
  "utf8"
);

const MASS_ABBREVIATIONS = ["mgs", "ozs"] as const;
const LITER_ABBREVIATIONS = ["lt", "ltr"] as const;
const ALL_ABBREVIATIONS = [...MASS_ABBREVIATIONS, ...LITER_ABBREVIATIONS] as const;
const MG_G = 0.001;
const OZ_G = 28.349523125;
const LITER_ML = 1000;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "House spice",
    category: "Dry",
    unit: "mgs",
    current_quantity: 10,
    par_level: 20,
    reorder_threshold: 5,
    estimated_unit_cost: 4,
    supplier_id: "10000000-0000-4000-8000-000000000008",
    supplier_name: "Supplier A",
    last_updated: "2026-07-26T10:00:00.000Z",
    ...overrides
  };
}

test("SQL and TypeScript admit the same mgs/ozs/lt/ltr abbreviations", () => {
  assert.match(
    migration,
    /when 'mgs' then 'g'/,
    "SQL canonical unit missing for mgs"
  );
  assert.match(
    migration,
    /when 'mgs' then 0\.001\b/,
    "SQL quantity missing for mgs"
  );
  assert.match(
    operationalMapping,
    /mgs:\s*\{\s*multiplier:\s*0\.001,\s*unit:\s*"g"/,
    "TypeScript DIRECT_UNITS missing for mgs"
  );

  assert.match(
    migration,
    /when 'ozs' then 'g'/,
    "SQL canonical unit missing for ozs"
  );
  assert.match(
    migration,
    /when 'ozs' then 28\.349523125\b/,
    "SQL quantity missing for ozs"
  );
  assert.match(
    operationalMapping,
    /ozs:\s*\{\s*multiplier:\s*28\.349523125,\s*unit:\s*"g"/,
    "TypeScript DIRECT_UNITS missing for ozs"
  );

  for (const unit of LITER_ABBREVIATIONS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1000\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*1000,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...MGS_OZS_LT_LTR_STANDARD_UNITS].sort(),
    [...ALL_ABBREVIATIONS].sort()
  );

  // Labeled evidence: MISE-004C purchase-line dimension vocabulary already
  // names these abbreviations beside mg/oz and l/liter.
  assert.match(purchaseLineLedger, /\('mgs','mass'\)/);
  assert.match(purchaseLineLedger, /\('ozs','mass'\)/);
  assert.match(purchaseLineLedger, /\('lt','volume'\)/);
  assert.match(purchaseLineLedger, /\('ltr','volume'\)/);
});

test("migration normalizes keys, retains prior vocabulary, and backfills draft rows only", () => {
  assert.match(
    migration,
    /create or replace function private\.normalize_standard_unit_key\(p_unit text\)/
  );
  assert.match(migration, /replace\(coalesce\(p_unit, ''\), '\.', ''\)/);
  assert.match(
    migration,
    /create or replace function private\.canonical_unit_for_standard_unit\(p_unit text\)/
  );
  assert.match(
    migration,
    /create or replace function private\.canonical_quantity_per_standard_unit\(p_unit text\)/
  );
  assert.match(
    migration,
    /select case private\.normalize_standard_unit_key\(p_unit\)/
  );
  assert.equal(
    (migration.match(/select case private\.normalize_standard_unit_key\(p_unit\)/g) ?? []).length,
    2
  );
  for (const unit of [
    "cup",
    "pint",
    "quart",
    "gallon",
    "gal",
    "gals",
    "pt",
    "pts",
    "qt",
    "qts",
    "litre",
    "units",
    "piece",
    "pcs",
    "floz",
    "fluidounce",
    "gm",
    "kilo",
    "tbs",
    "tbl",
    "cc",
    "cm3",
    "mg",
    "milligram",
    "milligrams",
    "ts",
    "tspn",
    "cl",
    "centiliter",
    "dl",
    "decilitre",
    "hl",
    "hectoliter",
    "hectolitre"
  ] as const) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then`),
      `retained vocabulary missing for ${unit}`
    );
  }
  assert.match(
    migration,
    /revoke all on function private\.normalize_standard_unit_key\(text\)/
  );
  assert.match(
    migration,
    /revoke all on function private\.canonical_unit_for_standard_unit\(text\)/
  );
  assert.match(
    migration,
    /revoke all on function private\.canonical_quantity_per_standard_unit\(text\)/
  );
  assert.match(
    migration,
    /canonical_unit_verification_status is distinct from 'verified'[\s\S]*or item\.canonical_unit is null[\s\S]*or item\.canonical_quantity_per_unit is null/
  );
  assert.doesNotMatch(migration, /drop function private\.canonical_unit_for_standard_unit/i);
  assert.doesNotMatch(
    migration,
    /grant[^;]*normalize_standard_unit_key[^;]*to authenticated/i
  );
});

test("TypeScript normalizes mgs/ozs/lt/ltr abbreviations onto g/ml standards", () => {
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "mgs" }), {
    ok: true,
    quantity: MG_G,
    unit: "g",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "mgs." }), {
    ok: true,
    quantity: MG_G * 2,
    unit: "g",
    blockers: []
  });
  assert.equal(canonicalInventoryUnit("mgs"), "mg");
  assert.equal(canonicalInventoryUnit("mgs."), "mg");
  assert.equal(inventoryUnitsAreCompatible("mgs", "mg"), true);
  assert.equal(inventoryUnitsAreCompatible("mgs", "oz"), false);

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "ozs" }), {
    ok: true,
    quantity: OZ_G,
    unit: "g",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "ozs." }), {
    ok: true,
    quantity: OZ_G * 3,
    unit: "g",
    blockers: []
  });
  assert.equal(canonicalInventoryUnit("ozs"), "oz");
  assert.equal(canonicalInventoryUnit("ozs."), "oz");
  assert.equal(inventoryUnitsAreCompatible("ozs", "oz"), true);
  assert.equal(inventoryUnitsAreCompatible("ozs", "ounces"), true);
  assert.equal(inventoryUnitsAreCompatible("ozs", "mgs"), false);

  for (const unit of LITER_ABBREVIATIONS) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: LITER_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${LITER_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "l");
    assert.equal(canonicalInventoryUnit(`${unit}.`), "l");
    assert.equal(inventoryUnitsAreCompatible(unit, "l"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "liter"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "litre"), true);
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "lt" }), {
    ok: true,
    quantity: LITER_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.equal(inventoryUnitsAreCompatible("lt", "ltr"), true);
  assert.equal(inventoryUnitsAreCompatible("lt", "mgs"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /mgs:\s*"mg"/);
  assert.match(inventoryUnits, /ozs:\s*"oz"/);
  assert.match(inventoryUnits, /lt:\s*"l"/);
  assert.match(inventoryUnits, /ltr:\s*"l"/);
});

test("client inventory shape verifies mgs/ozs/lt/ltr abbreviation units", () => {
  const mgs = normalizeInventoryItem(item({ unit: "mgs" }));
  assert.equal(mgs.canonical_unit, "g");
  assert.equal(mgs.canonical_quantity_per_unit, MG_G);
  assert.equal(mgs.canonical_unit_verification_status, "verified");

  const dottedMgs = normalizeInventoryItem(item({ unit: "mgs.", item_name: "Vanilla" }));
  assert.equal(dottedMgs.canonical_unit, "g");
  assert.equal(dottedMgs.canonical_quantity_per_unit, MG_G);
  assert.equal(dottedMgs.canonical_unit_verification_status, "verified");

  const ozs = normalizeInventoryItem(item({ unit: "ozs", item_name: "Cheese" }));
  assert.equal(ozs.canonical_unit, "g");
  assert.equal(ozs.canonical_quantity_per_unit, OZ_G);
  assert.equal(ozs.canonical_unit_verification_status, "verified");

  const dottedOzs = normalizeInventoryItem(item({ unit: "ozs.", item_name: "Butter" }));
  assert.equal(dottedOzs.canonical_unit, "g");
  assert.equal(dottedOzs.canonical_quantity_per_unit, OZ_G);
  assert.equal(dottedOzs.canonical_unit_verification_status, "verified");

  const lt = normalizeInventoryItem(item({ unit: "lt", item_name: "Stock" }));
  assert.equal(lt.canonical_unit, "ml");
  assert.equal(lt.canonical_quantity_per_unit, LITER_ML);
  assert.equal(lt.canonical_unit_verification_status, "verified");

  const ltr = normalizeInventoryItem(item({ unit: "ltr", item_name: "Oil" }));
  assert.equal(ltr.canonical_unit, "ml");
  assert.equal(ltr.canonical_quantity_per_unit, LITER_ML);
  assert.equal(ltr.canonical_unit_verification_status, "verified");

  const dottedLt = normalizeInventoryItem(item({ unit: "lt.", item_name: "Milk" }));
  assert.equal(dottedLt.canonical_unit, "ml");
  assert.equal(dottedLt.canonical_quantity_per_unit, LITER_ML);
  assert.equal(dottedLt.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
