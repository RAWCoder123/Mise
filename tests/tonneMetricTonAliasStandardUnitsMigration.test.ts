import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  TONNE_METRIC_TON_ALIAS_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203120000_tonne_metric_ton_alias_standard_units.sql",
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

const TONNE_UNITS = [
  "tonne",
  "tonnes",
  "metric ton",
  "metric tons",
  "metric tonne",
  "metric tonnes"
] as const;
const TONNE_GRAMS = 1_000_000;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Bulk flour",
    category: "Dry Goods",
    unit: "tonne",
    current_quantity: 2,
    par_level: 4,
    reorder_threshold: 1,
    estimated_unit_cost: 800,
    supplier_id: "10000000-0000-4000-8000-000000000008",
    supplier_name: "Supplier A",
    last_updated: "2026-07-26T10:00:00.000Z",
    ...overrides
  };
}

test("SQL and TypeScript admit the same tonne / metric ton aliases", () => {
  for (const unit of TONNE_UNITS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'g'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1000000\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(
        `${unit.includes(" ") ? `"${unit}"` : unit}:\\s*\\{\\s*multiplier:\\s*1_000_000,\\s*unit:\\s*"g"`
      ),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...TONNE_METRIC_TON_ALIAS_STANDARD_UNITS].sort(),
    [...TONNE_UNITS].sort()
  );

  // Labeled evidence: Cambridge Dictionary defines tonne as 1,000 kilograms
  // (also metric ton). Collins records tonne as 1,000 kg / metric ton.
  // Prior tips already admit kg / kilogram / kilograms / kilo / kilos / kgs /
  // kilogramme / kilogrammes at the 1000 g factor.
  assert.match(migration, /when 'kg' then/);
  assert.match(migration, /when 'kilogram' then/);
  assert.match(migration, /when 'kilograms' then/);
  assert.match(migration, /when 'kilo' then/);
  assert.match(migration, /when 'kilos' then/);
  assert.match(migration, /when 'kgs' then/);
  assert.match(migration, /when 'kilogramme' then/);
  assert.match(migration, /when 'kilogrammes' then/);
  assert.match(migration, /Cambridge\/Collins-labeled tonne \/ metric ton spellings/);

  // Ambiguous US/UK ton spellings and bare t stay fail-closed.
  assert.doesNotMatch(migration, /when 'ton' then/);
  assert.doesNotMatch(migration, /when 'tons' then/);
  assert.doesNotMatch(migration, /when 't' then/);
  assert.doesNotMatch(migration, /when 'short ton' then/);
  assert.doesNotMatch(migration, /when 'long ton' then/);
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
    "kilogramme",
    "kilogrammes",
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

test("TypeScript normalizes tonne / metric ton aliases onto the gram standard", () => {
  for (const unit of TONNE_UNITS) {
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit }), {
      ok: true,
      quantity: TONNE_GRAMS,
      unit: "g",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: `${unit}.` }), {
      ok: true,
      quantity: TONNE_GRAMS * 2,
      unit: "g",
      blockers: []
    });
    assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: unit.toUpperCase() }), {
      ok: true,
      quantity: TONNE_GRAMS,
      unit: "g",
      blockers: []
    });
    assert.equal(canonicalInventoryUnit(unit), "tonne");
    assert.equal(canonicalInventoryUnit(`${unit}.`), "tonne");
    assert.equal(inventoryUnitsAreCompatible(unit, "tonne"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "tonnes"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "metric ton"), true);
    assert.equal(inventoryUnitsAreCompatible(`${unit}.`, "tonne"), true);
    assert.equal(inventoryUnitsAreCompatible(unit, "ml"), false);
    assert.equal(inventoryUnitsAreCompatible(unit, "kg"), false);
    assert.equal(inventoryUnitsAreCompatible(unit, "g"), false);
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 0.5, unit: "tonnes" }), {
    ok: true,
    quantity: 500_000,
    unit: "g",
    blockers: []
  });

  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /tonne:\s*"tonne"/);
  assert.match(inventoryUnits, /tonnes:\s*"tonne"/);
  assert.match(inventoryUnits, /"metric ton":\s*"tonne"/);
  assert.match(inventoryUnits, /"metric tons":\s*"tonne"/);
  assert.match(inventoryUnits, /"metric tonne":\s*"tonne"/);
  assert.match(inventoryUnits, /"metric tonnes":\s*"tonne"/);

  // Pack/container words and ambiguous ton spellings stay fail-closed.
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "case" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "btl" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "ton" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "tons" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "t" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "short ton" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "long ton" }).ok, false);
});

test("client inventory shape verifies tonne / metric ton alias units", () => {
  for (const unit of TONNE_UNITS) {
    const normalized = normalizeInventoryItem(item({ unit }));
    assert.equal(normalized.canonical_unit, "g");
    assert.equal(normalized.canonical_quantity_per_unit, TONNE_GRAMS);
    assert.equal(normalized.canonical_unit_verification_status, "verified");

    const dotted = normalizeInventoryItem(
      item({ unit: `${unit}.`, item_name: `Flour-${unit}` })
    );
    assert.equal(dotted.canonical_unit, "g");
    assert.equal(dotted.canonical_quantity_per_unit, TONNE_GRAMS);
    assert.equal(dotted.canonical_unit_verification_status, "verified");
  }

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");

  const ambiguousTon = normalizeInventoryItem(item({ unit: "ton" }));
  assert.equal(ambiguousTon.canonical_unit, null);
  assert.equal(ambiguousTon.canonical_unit_verification_status, "draft");
});
