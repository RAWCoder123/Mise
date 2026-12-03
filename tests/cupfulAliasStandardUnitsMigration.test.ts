import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  CUPFUL_ALIAS_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203140000_cupful_alias_standard_units.sql",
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

const CUPFUL_UNITS = ["cupful", "cupfuls", "cupsful"] as const;
const CUP_ML = 236.5882365;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Stock broth",
    category: "Dairy & Liquids",
    unit: "cupful",
    current_quantity: 8,
    par_level: 16,
    reorder_threshold: 4,
    estimated_unit_cost: 0.4,
    supplier_id: "10000000-0000-4000-8000-000000000008",
    supplier_name: "Supplier A",
    last_updated: "2026-07-26T10:00:00.000Z",
    ...overrides
  };
}

test("SQL and TypeScript admit the same cupful aliases", () => {
  for (const unit of CUPFUL_UNITS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 236\\.5882365\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*236\\.5882365,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...CUPFUL_ALIAS_STANDARD_UNITS].sort(),
    [...CUPFUL_UNITS].sort()
  );

  // Labeled evidence: Cambridge Dictionary defines cupful as the amount a cup
  // holds; Oxford records cupfuls and the older cupsful plural. Culinary tip
  // already admits cup / cups at the same US customary factor.
  assert.match(migration, /when 'cup' then/);
  assert.match(migration, /when 'cups' then/);
  assert.match(migration, /Cambridge\/Oxford-labeled cupful/);
});

test("migration normalizes keys, retains prior vocabulary, and backfills draft rows only", () => {
  assert.match(
    migration,
    /create or replace function private\.normalize_standard_unit_key\(p_unit text\)/
  );
  assert.match(migration, /replace\(coalesce\(p_unit, ''\), '\.', ''\)/);
  // MISE-005D soft additive: every lower/trim in the normalizer stays COLLATE "C".
  assert.match(migration, /collate "C"/i);
  assert.match(
    migration,
    /pg_catalog\.lower\([\s\S]*collate "C"[\s\S]*\) collate "C"/i
  );
  assert.doesNotMatch(
    migration,
    /select nullif\(\s*lower\(\s*trim\(/i
  );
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
    "cups",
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
    "metric tonnes",
    "gramme",
    "grammes"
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

test("TypeScript normalizes cupful aliases onto the cup ml standard", () => {
  for (const unit of CUPFUL_UNITS) {
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit }), {
      ok: true,
      quantity: CUP_ML,
      unit: "ml",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: `${unit}.` }), {
      ok: true,
      quantity: CUP_ML * 2,
      unit: "ml",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: unit.toUpperCase() }), {
      ok: true,
      quantity: CUP_ML,
      unit: "ml",
      blockers: []
    });
    assert.equal(canonicalInventoryUnit(unit), "cup");
    assert.equal(canonicalInventoryUnit(`${unit}.`), "cup");
    assert.equal(inventoryUnitsAreCompatible(unit, "cup"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "cups"), true);
    assert.equal(inventoryUnitsAreCompatible(`${unit}.`, "cup"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "ml"), false);
    assert.equal(inventoryUnitsAreCompatible(unit, "tbsp"), false);
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 0.5, unit: "cupfuls" }), {
    ok: true,
    quantity: CUP_ML * 0.5,
    unit: "ml",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /cupful:\s*"cup"/);
  assert.match(inventoryUnits, /cupfuls:\s*"cup"/);
  assert.match(inventoryUnits, /cupsful:\s*"cup"/);
  assert.match(inventoryUnits, /cup:\s*"cup"/);
  assert.match(inventoryUnits, /cups:\s*"cup"/);
  assert.match(inventoryUnits, /function asciiLowerCLocale/);
  assert.match(operationalMapping, /function asciiLowerCLocale/);
  // Runtime path must not call locale-sensitive lowercasing (comments may name it).
  assert.doesNotMatch(
    operationalMapping,
    /normalizeUnit\([\s\S]*?toLocaleLowerCase\(/
  );
  assert.doesNotMatch(
    inventoryUnits,
    /canonicalInventoryUnit\([\s\S]*?toLocaleLowerCase\(/
  );
  assert.doesNotMatch(
    operationalMapping,
    /return value\.trim\(\)\.toLocaleLowerCase/
  );
  assert.doesNotMatch(
    inventoryUnits,
    /value\?\.trim\(\)\.toLowerCase\(\)/
  );

  // Pack/container words stay fail-closed.
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "case" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "btl" }).ok, false);
});

test("client inventory shape verifies cupful alias units", () => {
  for (const unit of CUPFUL_UNITS) {
    const normalized = normalizeInventoryItem(item({ unit }));
    assert.equal(normalized.canonical_unit, "ml");
    assert.equal(normalized.canonical_quantity_per_unit, CUP_ML);
    assert.equal(normalized.canonical_unit_verification_status, "verified");

    const dotted = normalizeInventoryItem(
      item({ unit: `${unit}.`, item_name: `Broth-${unit}` })
    );
    assert.equal(dotted.canonical_unit, "ml");
    assert.equal(dotted.canonical_quantity_per_unit, CUP_ML);
    assert.equal(dotted.canonical_unit_verification_status, "verified");
  }

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
