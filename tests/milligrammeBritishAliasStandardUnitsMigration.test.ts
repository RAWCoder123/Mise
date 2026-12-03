import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  MILLIGRAMME_BRITISH_ALIAS_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203100000_milligramme_british_alias_standard_units.sql",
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

const MILLIGRAMME_UNITS = ["milligramme", "milligrammes"] as const;
const MG_GRAMS = 0.001;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Ascorbic acid",
    category: "Additives",
    unit: "milligramme",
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

test("SQL and TypeScript admit the same British milligramme aliases", () => {
  for (const unit of MILLIGRAMME_UNITS) {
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
    [...MILLIGRAMME_BRITISH_ALIAS_STANDARD_UNITS].sort(),
    [...MILLIGRAMME_UNITS].sort()
  );

  // Labeled evidence: Cambridge Dictionary lists milligram with UK also
  // milligramme; Collins notes in BRIT also use milligramme / milligrammes.
  // Tip #1440 already admits mg / milligram / milligrams; tip #1445 admits mgs.
  assert.match(migration, /when 'mg' then/);
  assert.match(migration, /when 'milligram' then/);
  assert.match(migration, /when 'milligrams' then/);
  assert.match(migration, /when 'mgs' then/);
  assert.match(migration, /Cambridge\/Collins-labeled British milligramme spellings/);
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

test("TypeScript normalizes British milligramme aliases onto the gram standard", () => {
  for (const unit of MILLIGRAMME_UNITS) {
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit }), {
      ok: true,
      quantity: MG_GRAMS,
      unit: "g",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: `${unit}.` }), {
      ok: true,
      quantity: MG_GRAMS * 2,
      unit: "g",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: unit.toUpperCase() }), {
      ok: true,
      quantity: MG_GRAMS,
      unit: "g",
      blockers: []
    });
    assert.equal(canonicalInventoryUnit(unit), "g");
    assert.equal(canonicalInventoryUnit(`${unit}.`), "g");
    assert.equal(inventoryUnitsAreCompatible(unit, "g"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "mg"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "milligram"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "milligrams"), true);
    assert.equal(inventoryUnitsAreCompatible(`${unit}.`, "gram"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "ml"), false);
    assert.equal(inventoryUnitsAreCompatible(unit, "kg"), false);
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1000, unit: "milligrammes" }), {
    ok: true,
    quantity: 1,
    unit: "g",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /milligramme:\s*"g"/);
  assert.match(inventoryUnits, /milligrammes:\s*"g"/);
  assert.match(inventoryUnits, /mg:\s*"g"/);
  assert.match(inventoryUnits, /milligram:\s*"g"/);
  assert.match(inventoryUnits, /milligrams:\s*"g"/);

  // Pack/container words stay fail-closed.
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "case" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "btl" }).ok, false);
});

test("client inventory shape verifies British milligramme alias units", () => {
  for (const unit of MILLIGRAMME_UNITS) {
    const normalized = normalizeInventoryItem(item({ unit }));
    assert.equal(normalized.canonical_unit, "g");
    assert.equal(normalized.canonical_quantity_per_unit, MG_GRAMS);
    assert.equal(normalized.canonical_unit_verification_status, "verified");

    const dotted = normalizeInventoryItem(
      item({ unit: `${unit}.`, item_name: `Additive-${unit}` })
    );
    assert.equal(dotted.canonical_unit, "g");
    assert.equal(dotted.canonical_quantity_per_unit, MG_GRAMS);
    assert.equal(dotted.canonical_unit_verification_status, "verified");
  }

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
