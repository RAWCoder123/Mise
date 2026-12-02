import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  normalizeOperationalQuantity,
  TABLESPOON_SHORT_ALIAS_STANDARD_UNITS
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202220000_tablespoon_short_alias_standard_units.sql", import.meta.url),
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

const TABLESPOON_SHORTS = ["tbs", "tbl"] as const;
const TBSP_ML = 14.78676478125;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Olive oil",
    category: "Oils",
    unit: "tbs",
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

test("SQL and TypeScript admit the same tablespoon short aliases", () => {
  for (const unit of TABLESPOON_SHORTS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 14\\.78676478125\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*14\\.78676478125,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...TABLESPOON_SHORT_ALIAS_STANDARD_UNITS].sort(),
    [...TABLESPOON_SHORTS].sort()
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
    "kilo"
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

test("TypeScript normalizes tablespoon shorts onto the tbsp → ml standard", () => {
  for (const unit of TABLESPOON_SHORTS) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: TBSP_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${TBSP_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "tbsp");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "tbs" }), {
    ok: true,
    quantity: TBSP_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "tbl." }), {
    ok: true,
    quantity: TBSP_ML * 2,
    unit: "ml",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("tbs", "tbsp"), true);
  assert.equal(inventoryUnitsAreCompatible("tbl", "tablespoon"), true);
  assert.equal(inventoryUnitsAreCompatible("tbs.", "tbsp"), true);
  assert.equal(inventoryUnitsAreCompatible("tbl", "tablespoons"), true);
  assert.equal(inventoryUnitsAreCompatible("tbs", "tsp"), false);
  assert.equal(inventoryUnitsAreCompatible("tbl", "ml"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /tbs:\s*"tbsp"/);
  assert.match(inventoryUnits, /tbl:\s*"tbsp"/);
  assert.match(inventoryUnits, /tablespoon:\s*"tbsp"/);
});

test("client inventory shape verifies tablespoon short alias units", () => {
  const tbs = normalizeInventoryItem(item({ unit: "tbs" }));
  assert.equal(tbs.canonical_unit, "ml");
  assert.equal(tbs.canonical_quantity_per_unit, TBSP_ML);
  assert.equal(tbs.canonical_unit_verification_status, "verified");

  const tbl = normalizeInventoryItem(item({ unit: "tbl", item_name: "Vinegar" }));
  assert.equal(tbl.canonical_unit, "ml");
  assert.equal(tbl.canonical_quantity_per_unit, TBSP_ML);
  assert.equal(tbl.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "tbs.", item_name: "Honey" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, TBSP_ML);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
