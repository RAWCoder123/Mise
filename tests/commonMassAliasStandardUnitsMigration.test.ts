import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  COMMON_MASS_ALIAS_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202210000_common_mass_alias_standard_units.sql", import.meta.url),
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

const GRAM_ALIASES = ["gm", "gr"] as const;
const KILOGRAM_ALIASES = ["kgs", "kilo", "kilos"] as const;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Flour",
    category: "Dry Goods",
    unit: "gm",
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

test("SQL and TypeScript admit the same common mass aliases", () => {
  for (const unit of GRAM_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'g'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*1,\\s*unit:\\s*"g"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  for (const unit of KILOGRAM_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'g'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1000\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*1000,\\s*unit:\\s*"g"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...COMMON_MASS_ALIAS_STANDARD_UNITS].sort(),
    [...GRAM_ALIASES, ...KILOGRAM_ALIASES].sort()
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
  for (const unit of ["cup", "pint", "quart", "gallon", "litre", "units", "piece", "pcs", "floz", "fluidounce"] as const) {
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

test("TypeScript normalizes common mass aliases onto gram standards", () => {
  for (const unit of GRAM_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: 1,
        unit: "g",
        blockers: []
      },
      `${unit} should normalize to 1 g`
    );
    assert.equal(canonicalInventoryUnit(unit), "g");
  }

  for (const unit of KILOGRAM_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: 1000,
        unit: "g",
        blockers: []
      },
      `${unit} should normalize to 1000 g`
    );
    assert.equal(canonicalInventoryUnit(unit), "kg");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2.5, unit: "gm" }), {
    ok: true,
    quantity: 2.5,
    unit: "g",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "kilo" }), {
    ok: true,
    quantity: 2000,
    unit: "g",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("gm", "g"), true);
  assert.equal(inventoryUnitsAreCompatible("gr", "gram"), true);
  assert.equal(inventoryUnitsAreCompatible("kilo", "kg"), true);
  assert.equal(inventoryUnitsAreCompatible("kilos", "kilograms"), true);
  assert.equal(inventoryUnitsAreCompatible("kgs", "kg"), true);
  assert.equal(inventoryUnitsAreCompatible("gm", "kg"), false);
  assert.equal(inventoryUnitsAreCompatible("kilo", "g"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /gm:\s*"g"/);
  assert.match(inventoryUnits, /gr:\s*"g"/);
  assert.match(inventoryUnits, /kilo:\s*"kg"/);
  assert.match(inventoryUnits, /kilos:\s*"kg"/);
});

test("client inventory shape verifies common mass alias units", () => {
  const gm = normalizeInventoryItem(item({ unit: "gm" }));
  assert.equal(gm.canonical_unit, "g");
  assert.equal(gm.canonical_quantity_per_unit, 1);
  assert.equal(gm.canonical_unit_verification_status, "verified");

  const gr = normalizeInventoryItem(item({ unit: "gr", item_name: "Sugar" }));
  assert.equal(gr.canonical_unit, "g");
  assert.equal(gr.canonical_quantity_per_unit, 1);
  assert.equal(gr.canonical_unit_verification_status, "verified");

  const kilo = normalizeInventoryItem(item({ unit: "kilo", item_name: "Rice" }));
  assert.equal(kilo.canonical_unit, "g");
  assert.equal(kilo.canonical_quantity_per_unit, 1000);
  assert.equal(kilo.canonical_unit_verification_status, "verified");

  const kgs = normalizeInventoryItem(item({ unit: "kgs", item_name: "Salt" }));
  assert.equal(kgs.canonical_unit, "g");
  assert.equal(kgs.canonical_quantity_per_unit, 1000);
  assert.equal(kgs.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
