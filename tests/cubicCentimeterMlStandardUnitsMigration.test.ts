import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  CUBIC_CENTIMETER_ML_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202230000_cubic_centimeter_ml_standard_units.sql", import.meta.url),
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

const CUBIC_CENTIMETER_ALIASES = ["cc", "cm3"] as const;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Simple syrup",
    category: "Syrups",
    unit: "cc",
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

test("SQL and TypeScript admit the same cubic-centimeter aliases", () => {
  for (const unit of CUBIC_CENTIMETER_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*1,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...CUBIC_CENTIMETER_ML_STANDARD_UNITS].sort(),
    [...CUBIC_CENTIMETER_ALIASES].sort()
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
    "tbl"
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

test("TypeScript normalizes cubic-centimeter aliases onto the ml standard", () => {
  for (const unit of CUBIC_CENTIMETER_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: 1,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to 1 ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "ml");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "cc" }), {
    ok: true,
    quantity: 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "c.c." }), {
    ok: true,
    quantity: 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "cm3" }), {
    ok: true,
    quantity: 3,
    unit: "ml",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("cc", "ml"), true);
  assert.equal(inventoryUnitsAreCompatible("cm3", "milliliter"), true);
  assert.equal(inventoryUnitsAreCompatible("c.c.", "ml"), true);
  assert.equal(inventoryUnitsAreCompatible("cc", "cm3"), true);
  assert.equal(inventoryUnitsAreCompatible("cc", "tbsp"), false);
  assert.equal(inventoryUnitsAreCompatible("cm3", "g"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /cc:\s*"ml"/);
  assert.match(inventoryUnits, /cm3:\s*"ml"/);
});

test("client inventory shape verifies cubic-centimeter alias units", () => {
  const cc = normalizeInventoryItem(item({ unit: "cc" }));
  assert.equal(cc.canonical_unit, "ml");
  assert.equal(cc.canonical_quantity_per_unit, 1);
  assert.equal(cc.canonical_unit_verification_status, "verified");

  const cm3 = normalizeInventoryItem(item({ unit: "cm3", item_name: "Vanilla extract" }));
  assert.equal(cm3.canonical_unit, "ml");
  assert.equal(cm3.canonical_quantity_per_unit, 1);
  assert.equal(cm3.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "c.c.", item_name: "Bitters" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, 1);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
