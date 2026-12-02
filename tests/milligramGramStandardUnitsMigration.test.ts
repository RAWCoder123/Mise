import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  MILLIGRAM_GRAM_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202300000_milligram_gram_standard_units.sql", import.meta.url),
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

const MILLIGRAM_ALIASES = ["mg", "milligram", "milligrams"] as const;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Caffeine powder",
    category: "Additives",
    unit: "mg",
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

test("SQL and TypeScript admit the same milligram aliases", () => {
  for (const unit of MILLIGRAM_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'g'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 0\\.001\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*0\\.001,\\s*unit:\\s*"g"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...MILLIGRAM_GRAM_STANDARD_UNITS].sort(),
    [...MILLIGRAM_ALIASES].sort()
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
    "cm3"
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

test("TypeScript normalizes milligram aliases onto the gram standard", () => {
  for (const unit of MILLIGRAM_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: 0.001,
        unit: "g",
        blockers: []
      },
      `${unit} should normalize to 0.001 g`
    );
    assert.equal(canonicalInventoryUnit(unit), "g");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "mg" }), {
    ok: true,
    quantity: 0.002,
    unit: "g",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "mg." }), {
    ok: true,
    quantity: 0.002,
    unit: "g",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1000, unit: "milligrams" }), {
    ok: true,
    quantity: 1,
    unit: "g",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("mg", "g"), true);
  assert.equal(inventoryUnitsAreCompatible("milligram", "gram"), true);
  assert.equal(inventoryUnitsAreCompatible("mg.", "g"), true);
  assert.equal(inventoryUnitsAreCompatible("mg", "milligrams"), true);
  assert.equal(inventoryUnitsAreCompatible("mg", "ml"), false);
  assert.equal(inventoryUnitsAreCompatible("milligrams", "kg"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /mg:\s*"g"/);
  assert.match(inventoryUnits, /milligram:\s*"g"/);
  assert.match(inventoryUnits, /milligrams:\s*"g"/);
});

test("client inventory shape verifies milligram alias units", () => {
  const mg = normalizeInventoryItem(item({ unit: "mg" }));
  assert.equal(mg.canonical_unit, "g");
  assert.equal(mg.canonical_quantity_per_unit, 0.001);
  assert.equal(mg.canonical_unit_verification_status, "verified");

  const milligram = normalizeInventoryItem(item({ unit: "milligram", item_name: "Ascorbic acid" }));
  assert.equal(milligram.canonical_unit, "g");
  assert.equal(milligram.canonical_quantity_per_unit, 0.001);
  assert.equal(milligram.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "mg.", item_name: "Salt tablets" }));
  assert.equal(dotted.canonical_unit, "g");
  assert.equal(dotted.canonical_quantity_per_unit, 0.001);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
