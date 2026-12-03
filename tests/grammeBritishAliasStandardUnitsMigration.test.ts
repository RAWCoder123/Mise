import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  GRAMME_BRITISH_ALIAS_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203130000_gramme_british_alias_standard_units.sql",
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

const GRAMME_UNITS = ["gramme", "grammes"] as const;
const GRAM_GRAMS = 1;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Caster sugar",
    category: "Dry Goods",
    unit: "gramme",
    current_quantity: 500,
    par_level: 1000,
    reorder_threshold: 250,
    estimated_unit_cost: 0.01,
    supplier_id: "10000000-0000-4000-8000-000000000008",
    supplier_name: "Supplier A",
    last_updated: "2026-07-26T10:00:00.000Z",
    ...overrides
  };
}

test("SQL and TypeScript admit the same British gramme aliases", () => {
  for (const unit of GRAMME_UNITS) {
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

  assert.deepEqual(
    [...GRAMME_BRITISH_ALIAS_STANDARD_UNITS].sort(),
    [...GRAMME_UNITS].sort()
  );

  // Labeled evidence: Cambridge Dictionary lists gram with UK also gramme;
  // Collins records gramme as a variant spelling of gram.
  // Prior tips already admit g / gram / grams / gm / gr.
  assert.match(migration, /when 'g' then/);
  assert.match(migration, /when 'gram' then/);
  assert.match(migration, /when 'grams' then/);
  assert.match(migration, /when 'gm' then/);
  assert.match(migration, /when 'gr' then/);
  assert.match(migration, /Cambridge\/Collins-labeled British gramme spellings/);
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
    "tbspn",
    "tbsps",
    "tablespoonful",
    "tablespoonfuls",
    "tablespoonsful",
    "cc",
    "cm3",
    "mg",
    "milligram",
    "milligrams",
    "milligramme",
    "milligrammes",
    "mgs",
    "ozs",
    "lt",
    "ltr",
    "ts",
    "tspn",
    "tsps",
    "teaspoonful",
    "teaspoonfuls",
    "teaspoonsful",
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
    "dz",
    "kilogramme",
    "kilogrammes",
    "tonne",
    "tonnes",
    "metric ton",
    "metric tons",
    "metric tonne",
    "metric tonnes"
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

test("TypeScript normalizes British gramme aliases onto the gram standard", () => {
  for (const unit of GRAMME_UNITS) {
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit }), {
      ok: true,
      quantity: GRAM_GRAMS,
      unit: "g",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: `${unit}.` }), {
      ok: true,
      quantity: GRAM_GRAMS * 2,
      unit: "g",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: unit.toUpperCase() }), {
      ok: true,
      quantity: GRAM_GRAMS,
      unit: "g",
      blockers: []
    });
    assert.equal(canonicalInventoryUnit(unit), "g");
    assert.equal(canonicalInventoryUnit(`${unit}.`), "g");
    assert.equal(inventoryUnitsAreCompatible(unit, "g"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "gram"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "grams"), true);
    assert.equal(inventoryUnitsAreCompatible(`${unit}.`, "g"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "ml"), false);
    assert.equal(inventoryUnitsAreCompatible(unit, "kg"), false);
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 250, unit: "grammes" }), {
    ok: true,
    quantity: 250,
    unit: "g",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /gramme:\s*"g"/);
  assert.match(inventoryUnits, /grammes:\s*"g"/);
  assert.match(inventoryUnits, /gram:\s*"g"/);
  assert.match(inventoryUnits, /grams:\s*"g"/);

  // Pack/container words stay fail-closed.
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "case" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "btl" }).ok, false);
});

test("client inventory shape verifies British gramme alias units", () => {
  for (const unit of GRAMME_UNITS) {
    const normalized = normalizeInventoryItem(item({ unit }));
    assert.equal(normalized.canonical_unit, "g");
    assert.equal(normalized.canonical_quantity_per_unit, GRAM_GRAMS);
    assert.equal(normalized.canonical_unit_verification_status, "verified");

    const dotted = normalizeInventoryItem(
      item({ unit: `${unit}.`, item_name: `Sugar-${unit}` })
    );
    assert.equal(dotted.canonical_unit, "g");
    assert.equal(dotted.canonical_quantity_per_unit, GRAM_GRAMS);
    assert.equal(dotted.canonical_unit_verification_status, "verified");
  }

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
