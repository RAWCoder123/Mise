import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  normalizeOperationalQuantity,
  TEASPOON_SHORT_ALIAS_STANDARD_UNITS
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202310000_teaspoon_short_alias_standard_units.sql", import.meta.url),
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

const TEASPOON_SHORTS = ["ts", "tspn"] as const;
const TSP_ML = 4.92892159375;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Vanilla extract",
    category: "Baking",
    unit: "ts",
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

test("SQL and TypeScript admit the same teaspoon short aliases", () => {
  for (const unit of TEASPOON_SHORTS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 4\\.92892159375\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*4\\.92892159375,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...TEASPOON_SHORT_ALIAS_STANDARD_UNITS].sort(),
    [...TEASPOON_SHORTS].sort()
  );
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
    "milligrams"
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

test("TypeScript normalizes teaspoon shorts onto the tsp → ml standard", () => {
  for (const unit of TEASPOON_SHORTS) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: TSP_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${TSP_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "tsp");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "ts" }), {
    ok: true,
    quantity: TSP_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "tspn." }), {
    ok: true,
    quantity: TSP_ML * 2,
    unit: "ml",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("ts", "tsp"), true);
  assert.equal(inventoryUnitsAreCompatible("tspn", "teaspoon"), true);
  assert.equal(inventoryUnitsAreCompatible("ts.", "tsp"), true);
  assert.equal(inventoryUnitsAreCompatible("tspn", "teaspoons"), true);
  assert.equal(inventoryUnitsAreCompatible("ts", "tbsp"), false);
  assert.equal(inventoryUnitsAreCompatible("tspn", "ml"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /ts:\s*"tsp"/);
  assert.match(inventoryUnits, /tspn:\s*"tsp"/);
  assert.match(inventoryUnits, /teaspoon:\s*"tsp"/);
});

test("client inventory shape verifies teaspoon short alias units", () => {
  const ts = normalizeInventoryItem(item({ unit: "ts" }));
  assert.equal(ts.canonical_unit, "ml");
  assert.equal(ts.canonical_quantity_per_unit, TSP_ML);
  assert.equal(ts.canonical_unit_verification_status, "verified");

  const tspn = normalizeInventoryItem(item({ unit: "tspn", item_name: "Salt" }));
  assert.equal(tspn.canonical_unit, "ml");
  assert.equal(tspn.canonical_quantity_per_unit, TSP_ML);
  assert.equal(tspn.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "ts.", item_name: "Pepper" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, TSP_ML);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
