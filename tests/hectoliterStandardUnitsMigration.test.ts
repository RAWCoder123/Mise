import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  HECTOLITER_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261203030000_hectoliter_standard_units.sql", import.meta.url),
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

const HECTOLITER_ALIASES = [
  "hl",
  "hectoliter",
  "hectoliters",
  "hectolitre",
  "hectolitres"
] as const;
const HL_ML = 100000;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "House lager keg",
    category: "Beverage",
    unit: "hl",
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

test("SQL and TypeScript admit the same hectoliter aliases", () => {
  for (const unit of HECTOLITER_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 100000\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*100000,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...HECTOLITER_STANDARD_UNITS].sort(),
    [...HECTOLITER_ALIASES].sort()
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
    "cm3",
    "mg",
    "milligram",
    "milligrams",
    "ts",
    "tspn",
    "cl",
    "centiliter",
    "dl",
    "decilitre"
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

test("TypeScript normalizes hectoliters onto the hl → ml standard", () => {
  for (const unit of HECTOLITER_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: HL_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${HL_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "hl");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "hl" }), {
    ok: true,
    quantity: HL_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "hl." }), {
    ok: true,
    quantity: HL_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "hectolitre" }), {
    ok: true,
    quantity: HL_ML * 3,
    unit: "ml",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("hl", "hectoliter"), true);
  assert.equal(inventoryUnitsAreCompatible("hl", "hectolitre"), true);
  assert.equal(inventoryUnitsAreCompatible("hl.", "hectoliters"), true);
  assert.equal(inventoryUnitsAreCompatible("hl", "l"), false);
  assert.equal(inventoryUnitsAreCompatible("hl", "ml"), false);
  assert.equal(inventoryUnitsAreCompatible("hl", "cl"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /hl:\s*"hl"/);
  assert.match(inventoryUnits, /hectoliter:\s*"hl"/);
  assert.match(inventoryUnits, /hectolitre:\s*"hl"/);
});

test("client inventory shape verifies hectoliter alias units", () => {
  const hl = normalizeInventoryItem(item({ unit: "hl" }));
  assert.equal(hl.canonical_unit, "ml");
  assert.equal(hl.canonical_quantity_per_unit, HL_ML);
  assert.equal(hl.canonical_unit_verification_status, "verified");

  const british = normalizeInventoryItem(
    item({ unit: "hectolitres", item_name: "Pilsner" })
  );
  assert.equal(british.canonical_unit, "ml");
  assert.equal(british.canonical_quantity_per_unit, HL_ML);
  assert.equal(british.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "hl.", item_name: "Draft beer" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, HL_ML);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const spelled = normalizeInventoryItem(
    item({ unit: "hectoliter", item_name: "House IPA" })
  );
  assert.equal(spelled.canonical_unit, "ml");
  assert.equal(spelled.canonical_quantity_per_unit, HL_ML);
  assert.equal(spelled.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
