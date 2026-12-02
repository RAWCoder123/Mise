import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  COMPACT_FLUID_OUNCE_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202200000_compact_fluid_ounce_standard_units.sql", import.meta.url),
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

const FL_OZ_ML = 29.5735295625;

const COMPACT_AND_PUNCTUATED_FLUID_OUNCE_UNITS = [
  "floz",
  "fl.oz",
  "flozs",
  "fl.ozs",
  "fl ozs",
  "fl. ozs",
  "fluid oz",
  "fluid oz.",
  "fluidounce",
  "fluidounces",
  "FL OZ",
  "fl. oz"
] as const;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Oil",
    category: "Dry Goods",
    unit: "floz",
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

test("SQL and TypeScript admit the same compact fluid-ounce aliases", () => {
  for (const unit of COMPACT_FLUID_OUNCE_STANDARD_UNITS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 29\\.5735295625`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(
        unit.includes(" ")
          ? `"${unit}":\\s*\\{\\s*multiplier:\\s*29\\.5735295625,\\s*unit:\\s*"ml"`
          : `${unit}:\\s*\\{\\s*multiplier:\\s*29\\.5735295625,\\s*unit:\\s*"ml"`
      ),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }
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
  for (const unit of ["cup", "pint", "quart", "gallon", "litre", "units", "piece", "pcs"] as const) {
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

test("TypeScript normalizes compact and punctuated fluid-ounce labels onto ml", () => {
  assert.ok(
    operationalMapping.includes(".replace(/\\./g, \"\")"),
    "operationalMapping must strip periods"
  );
  assert.ok(
    inventoryUnits.includes(".replace(/\\./g, \"\")"),
    "inventoryUnits must strip periods"
  );

  for (const unit of COMPACT_AND_PUNCTUATED_FLUID_OUNCE_UNITS) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: FL_OZ_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to 1 fl oz in ml`
    );
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "floz" }), {
    ok: true,
    quantity: FL_OZ_ML * 2,
    unit: "ml",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("floz"), "fl oz");
  assert.equal(canonicalInventoryUnit("fl.oz"), "fl oz");
  assert.equal(canonicalInventoryUnit("fluid oz"), "fl oz");
  assert.equal(canonicalInventoryUnit("fluidounce"), "fl oz");
  assert.equal(canonicalInventoryUnit("fluid ounce"), "fl oz");
  assert.equal(inventoryUnitsAreCompatible("floz", "fl oz"), true);
  assert.equal(inventoryUnitsAreCompatible("fl.oz", "fluid ounce"), true);
  assert.equal(inventoryUnitsAreCompatible("fluidounces", "fl. oz"), true);
  assert.equal(inventoryUnitsAreCompatible("floz", "oz"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
});

test("client inventory shape verifies compact fluid-ounce units", () => {
  const floz = normalizeInventoryItem(item({ unit: "floz" }));
  assert.equal(floz.canonical_unit, "ml");
  assert.equal(floz.canonical_quantity_per_unit, FL_OZ_ML);
  assert.equal(floz.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "fl.oz", item_name: "Vinegar" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, FL_OZ_ML);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const fluidOz = normalizeInventoryItem(item({ unit: "fluid oz", item_name: "Cream" }));
  assert.equal(fluidOz.canonical_unit, "ml");
  assert.equal(fluidOz.canonical_quantity_per_unit, FL_OZ_ML);
  assert.equal(fluidOz.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
