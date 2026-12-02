import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import { normalizeOperationalQuantity } from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202190000_punctuated_standard_unit_keys.sql", import.meta.url),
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

const PUNCTUATED_STANDARD_UNITS = [
  "lb.",
  "lbs.",
  "oz.",
  "kg.",
  "fl. oz",
  "fl. oz.",
  "ea.",
  "tsp.",
  "tbsp."
] as const;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Chicken",
    category: "Protein",
    unit: "lb.",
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

test("migration introduces normalize_standard_unit_key and routes both canonical helpers through it", () => {
  assert.match(
    migration,
    /create or replace function private\.normalize_standard_unit_key\(p_unit text\)/
  );
  assert.match(migration, /replace\(coalesce\(p_unit, ''\), '\.', ''\)/);
  assert.match(migration, /regexp_replace\(/);
  assert.match(migration, /'\\s\+'/);
  assert.match(migration, /'g'/);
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
  assert.doesNotMatch(
    migration,
    /select case lower\(trim\(coalesce\(p_unit, ''\)\)\)/
  );
});

test("migration retains culinary and count vocabulary and backfills draft rows only", () => {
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

test("TypeScript strips periods before unit identity lookup", () => {
  assert.ok(
    operationalMapping.includes(".replace(/\\./g, \"\")"),
    "operationalMapping must strip periods"
  );
  assert.ok(
    inventoryUnits.includes(".replace(/\\./g, \"\")"),
    "inventoryUnits must strip periods"
  );

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "lb." }), {
    ok: true,
    quantity: 453.59237,
    unit: "g",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "fl. oz" }), {
    ok: true,
    quantity: 59.147059125,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "ea." }), {
    ok: true,
    quantity: 3,
    unit: "each",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "oz." }), {
    ok: true,
    quantity: 28.349523125,
    unit: "g",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("lb."), "lb");
  assert.equal(canonicalInventoryUnit("fl. oz"), "fl oz");
  assert.equal(canonicalInventoryUnit("ea."), "each");
  assert.equal(inventoryUnitsAreCompatible("lb.", "pounds"), true);
  assert.equal(inventoryUnitsAreCompatible("fl. oz.", "fl oz"), true);
  assert.equal(inventoryUnitsAreCompatible("oz.", "kg"), false);

  for (const unit of PUNCTUATED_STANDARD_UNITS) {
    const normalized = normalizeOperationalQuantity({ quantity: 1, unit });
    assert.equal(normalized.ok, true, `${unit} should normalize`);
  }
});

test("client inventory shape verifies punctuated standard units", () => {
  const lb = normalizeInventoryItem(item({ unit: "lb." }));
  assert.equal(lb.canonical_unit, "g");
  assert.equal(lb.canonical_quantity_per_unit, 453.59237);
  assert.equal(lb.canonical_unit_verification_status, "verified");

  const flOz = normalizeInventoryItem(item({ unit: "fl. oz", item_name: "Oil" }));
  assert.equal(flOz.canonical_unit, "ml");
  assert.equal(flOz.canonical_quantity_per_unit, 29.5735295625);
  assert.equal(flOz.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case." }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
