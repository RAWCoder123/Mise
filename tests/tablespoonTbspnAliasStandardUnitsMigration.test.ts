import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  normalizeOperationalQuantity,
  TABLESPOON_TBSPN_ALIAS_STANDARD_UNITS
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203070000_tablespoon_tbspn_alias_standard_units.sql",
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

const TBSPN_UNITS = ["tbspn"] as const;
const TBSP_ML = 14.78676478125;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Olive oil",
    category: "Oils",
    unit: "tbspn",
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

test("SQL and TypeScript admit the same tbspn tablespoon alias", () => {
  for (const unit of TBSPN_UNITS) {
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
    [...TABLESPOON_TBSPN_ALIAS_STANDARD_UNITS].sort(),
    [...TBSPN_UNITS].sort()
  );

  // Labeled evidence: Cambridge Dictionary lists tbspn beside tbsp; tip stack
  // already admits the parallel teaspoon form tspn and tablespoon shorts tbs/tbl.
  assert.match(migration, /when 'tspn' then/);
  assert.match(migration, /when 'tbs' then/);
  assert.match(migration, /when 'tbl' then/);
  assert.match(migration, /Cambridge-labeled tablespoon spelling `tbspn`/);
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
    "mgs",
    "ozs",
    "lt",
    "ltr",
    "ts",
    "tspn",
    "cl",
    "centiliter",
    "dl",
    "decilitre",
    "hl",
    "hectoliter",
    "hectolitre",
    "ct",
    "cnt",
    "dozen",
    "doz",
    "dz"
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

test("TypeScript normalizes tbspn onto the tbsp → ml standard", () => {
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "tbspn" }), {
    ok: true,
    quantity: TBSP_ML,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "tbspn." }), {
    ok: true,
    quantity: TBSP_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "TBSPN" }), {
    ok: true,
    quantity: TBSP_ML,
    unit: "ml",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("tbspn"), "tbsp");
  assert.equal(canonicalInventoryUnit("TBSPN."), "tbsp");
  assert.equal(inventoryUnitsAreCompatible("tbspn", "tbsp"), true);
  assert.equal(inventoryUnitsAreCompatible("tbspn", "tablespoon"), true);
  assert.equal(inventoryUnitsAreCompatible("tbspn.", "tablespoons"), true);
  assert.equal(inventoryUnitsAreCompatible("tbspn", "tsp"), false);
  assert.equal(inventoryUnitsAreCompatible("tbspn", "ml"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /tbspn:\s*"tbsp"/);
  assert.match(inventoryUnits, /tablespoon:\s*"tbsp"/);

  // Pack/container words stay fail-closed.
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "case" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "btl" }).ok, false);
});

test("client inventory shape verifies tbspn alias units", () => {
  const tbspn = normalizeInventoryItem(item({ unit: "tbspn" }));
  assert.equal(tbspn.canonical_unit, "ml");
  assert.equal(tbspn.canonical_quantity_per_unit, TBSP_ML);
  assert.equal(tbspn.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "tbspn.", item_name: "Vinegar" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, TBSP_ML);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
